import { publicProfiles } from "@/lib/profile";
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim().toLowerCase().slice(0, 120);
  const profiles = await publicProfiles();
  // Search only the approved public snapshot, never private drafts or contact information.
  const results = query ? profiles.filter(p => JSON.stringify(p.profile).toLowerCase().includes(query)) : profiles;
  return Response.json(results, { headers: { "Cache-Control": "no-store" } });
}
