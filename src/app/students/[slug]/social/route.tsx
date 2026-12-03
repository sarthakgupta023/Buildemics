import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { publicProfile } from "@/lib/profile";
import { profileSnapshotSchema } from "@/lib/validation";
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const result = await publicProfile((await params).slug);
  const profile = profileSnapshotSchema.safeParse(result?.profile);
  if (!result || !profile.success) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  return new ImageResponse(<div style={{ display:"flex", flexDirection:"column", justifyContent:"space-between", width:"100%", height:"100%", background:"#F1F5F6", color:"#252829", padding:"70px 80px", fontFamily:"sans-serif" }}><div style={{ display:"flex", justifyContent:"space-between", fontSize:24, fontWeight:700 }}><span>buildemics<span style={{ color:"#5C1FD0" }}>.</span></span><span style={{ fontSize:16, letterSpacing:2 }}>STUDENT DIRECTORY</span></div><div style={{ display:"flex", flexDirection:"column" }}><div style={{ color:"#5C1FD0", fontSize:18, fontWeight:700 }}>{result.isDemo ? "FICTIONAL DEMONSTRATION PROFILE" : result.researcherVerified ? "BUILDEMICS RESEARCHER" : "STUDENT PROFILE"}</div><div style={{ fontSize:72, fontWeight:700, marginTop:20 }}>{profile.data.name}</div><div style={{ fontSize:30, marginTop:16, color:"#626b6c" }}>{profile.data.headline}</div></div><div style={{ display:"flex", borderTop:"1px solid #cbd4d4", paddingTop:24, fontSize:20 }}>Curiosity, in good company.</div></div>, { width:1200, height:630, headers:{ "Cache-Control":"no-store" } });
}
