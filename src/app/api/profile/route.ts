import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureProfile } from "@/lib/profile";
import { body, error, sameOrigin } from "@/lib/request";
import { profileSchema } from "@/lib/validation";

export async function GET() {
  const user = await currentUser();
  if (!user) return error("Sign in required", 401);
  return NextResponse.json(await ensureProfile(user), { headers: { "Cache-Control": "private, no-store" } });
}
export async function PUT(request: Request) {
  if (!sameOrigin(request)) return error("Invalid origin", 403);
  const user = await currentUser();
  if (!user) return error("Sign in required", 401);
  const parsed = profileSchema.safeParse(await body(request));
  if (!parsed.success) return NextResponse.json({ error: "Invalid profile", details: parsed.error.flatten() }, { status: 400 });
  const { privacy, projects, research, ...fields } = parsed.data;
  const profile = await ensureProfile(user);
  try {
    await db.$transaction(async tx => {
      // Lock the owner's row so draft edits, publication, and revocation serialize.
      await tx.$queryRaw`SELECT id FROM "StudentProfile" WHERE id = ${profile.id}::uuid FOR UPDATE`;
      await tx.studentProfile.update({ where: { id: profile.id, userId: user.id }, data: { ...fields, privacy: { upsert: { create: privacy, update: privacy } } } });
      await tx.project.deleteMany({ where: { profileId: profile.id } });
      await tx.research.deleteMany({ where: { profileId: profile.id } });
      if (projects.length) await tx.project.createMany({ data: projects.map((item, position) => ({ ...item, profileId: profile.id, position })) });
      if (research.length) await tx.research.createMany({ data: research.map((item, position) => ({ ...item, profileId: profile.id, position })) });
    });
    return NextResponse.json(await ensureProfile(user), { headers: { "Cache-Control": "private, no-store" } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return error("This slug is already in use", 409);
    throw e;
  }
}
export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return error("Invalid origin", 403);
  const user = await currentUser();
  if (!user) return error("Sign in required", 401);
  // Uploaded objects must be deleted through Storage before removing their database records.
  const profile = await db.studentProfile.findUnique({ where: { userId: user.id }, include: { uploads: true } });
  if (profile?.uploads.length) return error("Delete uploads before deleting the profile", 409);
  await db.studentProfile.deleteMany({ where: { userId: user.id } });
  return new Response(null, { status: 204 });
}
