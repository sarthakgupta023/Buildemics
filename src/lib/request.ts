import { NextResponse } from "next/server";
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    const source = new URL(origin);
    const target = new URL(request.url);
    // Next.js may normalize the URL hostname to localhost in development;
    // compare the actual Host header while retaining the protocol check.
    return source.protocol === target.protocol && source.host === request.headers.get("host") && origin === source.origin;
  } catch { return false; }
}
export function error(message: string, status: number) { return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } }); }
export async function body(request: Request): Promise<unknown> { try { return await request.json(); } catch { return null; } }
