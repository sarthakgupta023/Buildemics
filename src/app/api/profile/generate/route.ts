import { z } from "zod";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureProfile } from "@/lib/profile";
import { body, error, sameOrigin } from "@/lib/request";
import { createClient } from "@/lib/supabase/server";
import { extractPdf } from "@/lib/ai/pdf";
import { generateProfile, GenerationError, type Source } from "@/lib/ai/gemini";

export const maxDuration = 120;
const input = z.object({ processingConsent: z.literal(true), groqConsent: z.boolean().default(false), uploadIds: z.array(z.string().uuid()).max(4), description: z.string().trim().max(20000), projectLinks: z.array(z.string().url().max(2048).refine(v => /^https?:\/\//i.test(v))).max(10), mode: z.enum(["profile", "headline", "bio"]) }).strict();
export async function POST(request: Request) {
  if (!sameOrigin(request)) return error("Invalid origin", 403);
  const user = await currentUser();
  if (!user) return error("Sign in required", 401);
  if (Number(request.headers.get("content-length") || 0) > 50000) return error("Request is too large", 413);
  const parsed = input.safeParse(await body(request));
  if (!parsed.success) return error("Confirm AI processing and provide valid sources.", 400);
  const { uploadIds, description, projectLinks, mode, groqConsent } = parsed.data;
  if (new Set(uploadIds).size !== uploadIds.length) return error("Each file can be selected only once.", 400);
  if (!uploadIds.length && !description && !projectLinks.length) return error("Add a file, project description or link first.", 400);
  const profile = await ensureProfile(user);
  const uploads = await db.upload.findMany({ where: { id: { in: uploadIds }, profile: { userId: user.id } } });
  if (uploads.length !== uploadIds.length) return error("A selected file was not found.", 404);
  if (uploads.reduce((sum, upload) => sum + upload.size, 0) > 12 * 1024 * 1024) return error("Selected files must total 12 MB or less.", 400);
  const sources: Source[] = [];
  if (description) sources.push({ label: "Project description", text: description });
  if (projectLinks.length) sources.push({ label: "Project links", text: projectLinks.join("\n") });
  const supabase = await createClient();
  for (const [index, upload] of uploads.entries()) {
    const { data, error: storageError } = await supabase.storage.from("student-uploads").download(upload.storagePath);
    if (storageError || !data) return error("A selected file could not be read. Please try again.", 502);
    if (data.size !== upload.size || data.size > 10 * 1024 * 1024) return error("A selected file is invalid or too large.", 400);
    const bytes = new Uint8Array(await data.arrayBuffer());
    if (upload.contentType === "application/pdf") {
      if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") return error("A selected PDF is invalid.", 400);
      try {
        const extracted = await extractPdf(bytes);
        // Sparse text likely means scanned pages; send the PDF inline for document processing.
        sources.push({ label: `File ${index + 1}`, text: extracted.text, ...(extracted.scanned ? { pdf: bytes } : {}) });
      } catch { return error("A PDF could not be read. Check that it is not encrypted or over 30 pages.", 400); }
    } else if (upload.contentType === "text/plain" && bytes.length <= 1024 * 1024) {
      try { sources.push({ label: `File ${index + 1}`, text: new TextDecoder("utf-8", { fatal: true }).decode(bytes).slice(0, 100000) }); } catch { return error("A text file is not valid UTF-8.", 400); }
    } else return error("Unsupported file type.", 400);
  }
  try {
    const generated = await generateProfile(sources, groqConsent);
    if (mode !== "profile") return Response.json({ suggestion: generated[mode], evidence: generated.evidence }, { headers: { "Cache-Control": "private, no-store" } });
    const saved = await db.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "StudentProfile" WHERE id = ${profile.id}::uuid FOR UPDATE`;
      const current = await tx.studentProfile.findUnique({ where: { id: profile.id, userId: user.id }, include: { projects: true, research: true } });
      if (!current || current.updatedAt.getTime() !== profile.updatedAt.getTime()) return false;
      const links = Array.isArray(current.links) ? current.links : [];
      await tx.studentProfile.update({ where: { id: profile.id }, data: { name: current.name || generated.name || "", school: current.school || generated.school || "", grade: current.grade || generated.grade || "", headline: current.headline || generated.headline || "", bio: current.bio || generated.bio || "", skills: current.skills.length ? current.skills : generated.skills, subjects: current.subjects.length ? current.subjects : generated.subjects, links: links.length ? current.links! : generated.links } });
      if (!current.projects.length && generated.projects.length) await tx.project.createMany({ data: generated.projects.map((p, position) => ({ ...p, profileId: profile.id, position })) });
      if (!current.research.length && generated.research.length) await tx.research.createMany({ data: generated.research.map((p, position) => ({ ...p, profileId: profile.id, position })) });
      return true;
    });
    if (!saved) return error("Your draft changed during generation. Your edits were preserved; please try again.", 409);
    return Response.json({ profile: await ensureProfile(user), evidence: generated.evidence, scannedFiles: sources.some(s => !!s.pdf) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (e) {
    if (e instanceof GenerationError) return error(e.message, e.status);
    throw e;
  }
}
