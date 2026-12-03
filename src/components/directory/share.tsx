"use client";
import { useState } from "react";
export function ShareProfile({ name }: { name: string }) {
  const [message, setMessage] = useState("");
  async function copy() { try { await navigator.clipboard.writeText(window.location.href); setMessage("Link copied."); } catch { setMessage("Could not copy the link. You can copy it from the address bar."); } }
  async function share() { if (!navigator.share) { await copy(); return; } try { await navigator.share({ title: `${name} | Buildemics`, url: window.location.href }); } catch (e) { if (!(e instanceof Error && e.name === "AbortError")) setMessage("Sharing is unavailable. Copy the link instead."); } }
  return <div className="share-actions"><button type="button" className="button secondary" onClick={() => void share()}>Share profile</button><button type="button" className="button secondary" onClick={() => void copy()}>Copy link</button><span role="status">{message}</span></div>;
}
