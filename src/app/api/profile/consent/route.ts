import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureProfile } from "@/lib/profile";
import { body, error, sameOrigin } from "@/lib/request";
import { consentSchema } from "@/lib/validation";
export async function POST(request: Request) {
  if (!sameOrigin(request)) return error("Invalid origin", 403);
  const user = await currentUser();
  if (!user) return error("Sign in required", 401);
  const parsed = consentSchema.safeParse(await body(request));
  if (!parsed.success) return error("Invalid consent", 400);
  const profile = await ensureProfile(user);
  const result = await db.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM "StudentProfile" WHERE id = ${profile.id}::uuid FOR UPDATE`;
    return tx.studentProfile.update({ where: { id: profile.id, userId: user.id }, data: { consent: parsed.data.consent, ...(!parsed.data.consent ? { published: false, publishedAt: null } : {}) }, select: { consent: true, published: true } });
  });
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
