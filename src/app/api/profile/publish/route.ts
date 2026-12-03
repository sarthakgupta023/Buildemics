import { Prisma } from "@prisma/client";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureProfile } from "@/lib/profile";
import { body, error, sameOrigin } from "@/lib/request";
import { publishSchema } from "@/lib/validation";
export async function POST(request: Request) {
  if (!sameOrigin(request)) return error("Invalid origin", 403);
  const user = await currentUser();
  if (!user) return error("Sign in required", 401);
  if (!publishSchema.safeParse(await body(request)).success) return error("Explicit approval is required", 400);
  const owner = await ensureProfile(user);
  let result;
  try {
  result = await db.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM "StudentProfile" WHERE id = ${owner.id}::uuid FOR UPDATE`;
    const p = await tx.studentProfile.findUniqueOrThrow({ where: { id: owner.id, userId: user.id }, include: { privacy: true, projects: { orderBy: { position: "asc" } }, research: { orderBy: { position: "asc" } } } });
    if (!p.consent || !p.name.trim()) return null;
    const snapshot: Prisma.InputJsonObject = { name: p.name, headline: p.headline, bio: p.bio, skills: p.skills, subjects: p.subjects, school: p.privacy?.showSchool ? p.school : null, grade: p.privacy?.showGrade ? p.grade : null, links: p.privacy?.showLinks ? p.links as Prisma.InputJsonValue : [], projects: p.projects.map(({ title, description, url }) => ({ title, description, url })), research: p.research.map(({ title, description, url }) => ({ title, description, url })) };
    await tx.studentProfile.update({ where: { id: p.id }, data: { publishedSnapshot: snapshot, publishedSlug: p.slug, published: true, publishedAt: new Date() } });
    return p.slug;
  });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return error("This published slug is already in use", 409);
    throw e;
  }
  if (!result) return error("Consent and a name are required before publishing", 400);
  return Response.json({ published: true, slug: result }, { headers: { "Cache-Control": "no-store" } });
}
export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return error("Invalid origin", 403);
  const user = await currentUser();
  if (!user) return error("Sign in required", 401);
  await db.studentProfile.updateMany({ where: { userId: user.id }, data: { published: false, publishedAt: null } });
  return new Response(null, { status: 204 });
}
