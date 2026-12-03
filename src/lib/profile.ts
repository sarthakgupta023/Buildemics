import "server-only";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import type { User } from "@supabase/supabase-js";

export async function ensureProfile(user: User) {
  await db.user.upsert({ where: { id: user.id }, create: { id: user.id, email: user.email }, update: { email: user.email } });
  return db.studentProfile.upsert({
    where: { userId: user.id },
    create: { userId: user.id, slug: `student-${user.id}`, privacy: { create: {} } },
    update: {}, include: { privacy: true, projects: { orderBy: { position: "asc" } }, research: { orderBy: { position: "asc" } }, uploads: true },
  });
}

export async function publicProfiles() {
  const records = await db.studentProfile.findMany({ where: { consent: true, published: true, publishedSnapshot: { not: Prisma.DbNull } }, select: { publishedSlug: true, researcherVerified: true, isDemo: true, publishedSnapshot: true }, orderBy: [{ researcherVerified: "desc" }, { publishedAt: "desc" }] });
  return records.map(({ publishedSlug, researcherVerified, isDemo, publishedSnapshot }) => ({ slug: publishedSlug, researcherVerified, isDemo, profile: publishedSnapshot }));
}
export async function publicProfile(slug: string) {
  const profile = await db.studentProfile.findFirst({ where: { publishedSlug: slug, consent: true, published: true, publishedSnapshot: { not: Prisma.DbNull } }, select: { publishedSlug: true, researcherVerified: true, isDemo: true, publishedSnapshot: true } });
  return profile && { slug: profile.publishedSlug, researcherVerified: profile.researcherVerified, isDemo: profile.isDemo, profile: profile.publishedSnapshot };
}
