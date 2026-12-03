import { publicProfile } from "@/lib/profile";
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const profile = await publicProfile((await params).slug);
  return profile ? Response.json(profile, { headers: { "Cache-Control": "no-store" } }) : Response.json({ error: "Not found" }, { status: 404, headers: { "Cache-Control": "no-store" } });
}
