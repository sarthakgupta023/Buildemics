"use client";
import { useState } from "react";

export function Publication({ initialConsent, initialPublished, publishedSlug }: { initialConsent: boolean; initialPublished: boolean; publishedSlug: string | null }) {
  const [consent, setConsent] = useState(initialConsent);
  const [published, setPublished] = useState(initialPublished);
  const [publicSlug, setPublicSlug] = useState(publishedSlug);
  const [approved, setApproved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function updateConsent(next: boolean) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/profile/consent", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ consent: next }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Could not update consent.");
      setConsent(data.consent); setPublished(data.published); setApproved(false);
      setMessage(next ? "Consent saved. Review your draft and publish when ready." : "Consent withdrawn. Your profile is no longer public.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Could not update consent."); } finally { setBusy(false); }
  }
  async function publish() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/profile/publish", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ approved: true }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Could not publish.");
      setPublished(true); setPublicSlug(data.slug); setApproved(false); setMessage("Your saved draft is published. New edits stay private until you publish again.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Could not publish."); } finally { setBusy(false); }
  }
  async function unpublish() {
    setBusy(true); setMessage("");
    try { const response = await fetch("/api/profile/publish", { method: "DELETE" }); if (!response.ok) throw new Error("Could not unpublish."); setPublished(false); setMessage("Your profile is no longer public."); } catch (e) { setMessage(e instanceof Error ? e.message : "Could not unpublish."); } finally { setBusy(false); }
  }
  return <section className="publication" aria-labelledby="publication-title"><p className="eyebrow">PUBLIC DIRECTORY</p><h2 id="publication-title">Sharing and consent</h2><p>Your profile is <strong>{consent && published ? "published" : "private"}</strong>. Withdrawing consent removes it from the directory and its public URL.</p><label className="check-row"><input type="checkbox" checked={consent} disabled={busy} onChange={e => void updateConsent(e.target.checked)} />Show my profile in the Buildemics public directory.</label>{consent && <><label className="check-row"><input type="checkbox" checked={approved} onChange={e => setApproved(e.target.checked)} disabled={busy} />I have reviewed my saved draft and approve it for publication.</label><div className="editor-actions"><button type="button" className="button" disabled={busy || !approved} onClick={() => void publish()}>{published ? "Publish latest draft" : "Publish profile"}</button>{published && <button type="button" className="button secondary" disabled={busy} onClick={() => void unpublish()}>Unpublish</button>}</div></>}{published && publicSlug && <p><a href={`/students/${encodeURIComponent(publicSlug)}`}>View published profile</a></p>}<p role="status" aria-live="polite">{message}</p></section>;
}
