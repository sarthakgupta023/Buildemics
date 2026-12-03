import { randomUUID } from "node:crypto";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureProfile } from "@/lib/profile";
import { error, sameOrigin } from "@/lib/request";
import { createClient } from "@/lib/supabase/server";
export async function POST(request: Request) {
  if (!sameOrigin(request)) return error("Invalid origin", 403);
  const user = await currentUser();
  if (!user) return error("Sign in required", 401);
  if (Number(request.headers.get("content-length") ?? 0) > 11 * 1024 * 1024) return error("File is too large", 413);
  let form: FormData;
  try { form = await request.formData(); } catch { return error("Invalid form data", 400); }
  const file = form.get("file");
  if (!(file instanceof File) || file.size < 1 || file.size > 10 * 1024 * 1024) return error("A PDF or text file up to 10 MB is required", 400);
  const pdf = file.type === "application/pdf" && file.name.toLowerCase().endsWith(".pdf");
  const plain = file.type === "text/plain" && file.name.toLowerCase().endsWith(".txt") && file.size <= 1024 * 1024;
  if (!pdf && !plain) return error("Use a PDF up to 10 MB or a text file up to 1 MB", 400);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (pdf && new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") return error("Invalid PDF", 400);
  if (plain) { try { const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); if (text.includes("\0")) throw new Error(); } catch { return error("Text files must be valid UTF-8", 400); } }
  const profile = await ensureProfile(user);
  const path = `${user.id}/${randomUUID()}.${pdf ? "pdf" : "txt"}`;
  const supabase = await createClient();
  const { error: uploadError } = await supabase.storage.from("student-uploads").upload(path, bytes, { contentType: file.type, upsert: false });
  if (uploadError) return error("Upload failed", 500);
  try {
    const upload = await db.upload.create({ data: { profileId: profile.id, storagePath: path, filename: file.name.slice(0, 255), contentType: file.type, size: file.size } });
    return Response.json(upload, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (e) { await supabase.storage.from("student-uploads").remove([path]); throw e; }
}
export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return error("Invalid origin", 403);
  const user = await currentUser();
  if (!user) return error("Sign in required", 401);
  const id = new URL(request.url).searchParams.get("id");
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return error("Invalid upload ID", 400);
  const upload = await db.upload.findFirst({ where: { id, profile: { userId: user.id } } });
  if (!upload) return error("Not found", 404);
  const supabase = await createClient();
  const { error: storageError } = await supabase.storage.from("student-uploads").remove([upload.storagePath]);
  if (storageError) return error("Could not delete upload", 500);
  await db.upload.delete({ where: { id: upload.id } });
  return new Response(null, { status: 204 });
}
