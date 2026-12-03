"use client";
import { useState } from "react";

type Item = { title: string; description: string; url: string | null };
type LinkItem = { label: string; url: string };
type Draft = { slug: string; name: string; school: string; grade: string; headline: string; bio: string; skills: string[]; subjects: string[]; links: LinkItem[]; projects: Item[]; research: Item[]; privacy: { showSchool: boolean; showGrade: boolean; showLinks: boolean } };
type Upload = { id: string; filename: string };
type Evidence = { claim: string; source: string; quote: string };
const fromResponse = (p: Draft): Draft => ({ slug: p.slug, name: p.name, school: p.school, grade: p.grade, headline: p.headline, bio: p.bio, skills: p.skills, subjects: p.subjects, links: p.links, projects: p.projects.map(({ title, description, url }) => ({ title, description, url })), research: p.research.map(({ title, description, url }) => ({ title, description, url })), privacy: p.privacy });
export function ProfileEditor({ initial, initialUploads }: { initial: Draft; initialUploads: Upload[] }) {
  const [draft, setDraft] = useState(initial);
  const [uploads, setUploads] = useState(initialUploads);
  const [selected, setSelected] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [projectLinks, setProjectLinks] = useState("");
  const [consent, setConsent] = useState(false);
  const [groqConsent, setGroqConsent] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [suggestion, setSuggestion] = useState<{ field: "headline" | "bio"; text: string } | null>(null);
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const change = <K extends keyof Draft>(field: K, value: Draft[K]) => { setDraft(d => ({ ...d, [field]: value })); setDirty(true); };
  async function save() {
    setBusy(true); setMessage("");
    try {
      const payload = { ...draft, skills: draft.skills.map(s => s.trim()).filter(Boolean), subjects: draft.subjects.map(s => s.trim()).filter(Boolean) };
      const response = await fetch("/api/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save draft.");
      setDraft(fromResponse(data)); setDirty(false); setMessage("Draft saved privately. Your published profile was not changed.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Could not save draft."); }
    finally { setBusy(false); }
  }
  async function upload(file: File) {
    setBusy(true); setMessage("");
    try { const body = new FormData(); body.set("file", file); const response = await fetch("/api/uploads", { method: "POST", body }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setUploads(list => [...list, { id: data.id, filename: data.filename }]); setSelected(list => [...list, data.id]); setMessage("File uploaded privately."); } catch (e) { setMessage(e instanceof Error ? e.message : "Upload failed."); } finally { setBusy(false); }
  }
  async function generate(mode: "profile" | "headline" | "bio") {
    if (dirty && mode === "profile") { setMessage("Save your edits before generating so they are preserved."); return; }
    setBusy(true); setMessage(""); setSuggestion(null);
    try {
      const response = await fetch("/api/profile/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ processingConsent: consent, groqConsent, uploadIds: selected, description, projectLinks: projectLinks.split("\n").map(s => s.trim()).filter(Boolean), mode }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error);
      setEvidence(data.evidence || []);
      if (mode === "profile") { const next = fromResponse(data.profile); setDraft(next); setMessage("Generated information was saved to empty draft fields. Review every detail before publishing." + (data.scannedFiles ? " Scanned PDFs were processed by Gemini." : "")); }
      else if (data.suggestion) { setSuggestion({ field: mode, text: data.suggestion }); setMessage("Review the suggestion before applying it."); }
      else setMessage("The sources did not support a suggestion for this field.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Generation failed. You can still edit your draft manually."); }
    finally { setBusy(false); }
  }
  const completion = Math.round(([!!draft.name.trim(), !!draft.headline.trim(), !!draft.bio.trim(), draft.skills.some(Boolean), draft.subjects.some(Boolean), draft.projects.length + draft.research.length > 0].filter(Boolean).length / 6) * 100);
  return <div className="editor"><div className="profile-progress"><p>Profile completion · {completion}%</p><div className="progress-track" role="progressbar" aria-label="Profile completion" aria-valuenow={completion} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${completion}%` }} /></div></div><details className="draft-preview"><summary>Preview your draft</summary><h3>{draft.name || "Your name"}</h3><p>{draft.headline || "Your headline"}</p>{draft.privacy.showSchool && draft.school && <p>{draft.school}</p>}{draft.privacy.showGrade && draft.grade && <p>Grade {draft.grade}</p>}<p>{draft.bio}</p><p>{draft.skills.filter(Boolean).join(" · ")}</p>{draft.projects.map((item, i) => <p key={i}><strong>{item.title}</strong> {item.description}</p>)}</details>
    <section className="editor-section"><h2>Build from your work</h2><p>Upload a resume or project file, or describe your work below. PDFs and UTF-8 text files are supported.</p><label className="editor-label">Upload a private file<input type="file" accept="application/pdf,text/plain,.pdf,.txt" disabled={busy} onChange={e => { const file = e.target.files?.[0]; if (file) void upload(file); e.currentTarget.value = ""; }} /></label>
      {uploads.map(file => <label key={file.id} className="check-row"><input type="checkbox" checked={selected.includes(file.id)} onChange={e => setSelected(s => e.target.checked ? [...s, file.id] : s.filter(id => id !== file.id))} /> {file.filename}</label>)}
      <label className="editor-label">Project descriptions<textarea value={description} maxLength={20000} onChange={e => setDescription(e.target.value)} rows={4} /></label>
      <label className="editor-label">Project links <span>One per line. Links are saved as references; we do not fetch their contents.</span><textarea value={projectLinks} onChange={e => setProjectLinks(e.target.value)} rows={2} /></label>
      <label className="check-row"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} /> I understand that selected files, project links, and descriptions will be sent to Google Gemini to generate a profile. Scanned PDFs are sent as complete documents. I agree to this processing.</label>
      <label className="check-row"><input type="checkbox" checked={groqConsent} onChange={e => setGroqConsent(e.target.checked)} /> If Gemini is unavailable, I also agree to send extracted text, descriptions and links to Groq for processing. Groq cannot read scanned PDFs without extractable text.</label>
      <div className="editor-actions"><button type="button" className="button" disabled={busy || !consent} onClick={() => void generate("profile")}>Generate draft</button><button type="button" className="button secondary" disabled={busy || !consent} onClick={() => void generate("headline")}>Suggest headline</button><button type="button" className="button secondary" disabled={busy || !consent} onClick={() => void generate("bio")}>Suggest biography</button></div>
      {suggestion && <div className="suggestion"><strong>Suggested {suggestion.field === "bio" ? "biography" : "headline"}</strong><p>{suggestion.text}</p><button type="button" className="button secondary" onClick={() => { change(suggestion.field, suggestion.text); setSuggestion(null); }}>Use suggestion</button></div>}
      {evidence.length > 0 && <details><summary>Review supporting excerpts</summary><ul>{evidence.map((e, i) => <li key={i}><strong>{e.claim}</strong> · {e.source}: “{e.quote}”</li>)}</ul></details>}
    </section>
    <section className="editor-section"><h2>Edit your draft</h2><p>All fields can be entered manually. Review generated information for accuracy and remove any personal contact details before publishing.</p>
      {([ ["slug", "Profile URL slug"], ["name", "Name"], ["school", "School"], ["grade", "Grade"], ["headline", "Headline"] ] as const).map(([field, label]) => <label className="editor-label" key={field}>{label}<input value={draft[field]} onChange={e => change(field, e.target.value)} /></label>)}
      <label className="editor-label">Biography<textarea rows={5} value={draft.bio} onChange={e => change("bio", e.target.value)} /></label>
      {([ ["skills", "Skills"], ["subjects", "Subjects"] ] as const).map(([field, label]) => <label className="editor-label" key={field}>{label} <span>Comma separated</span><input value={draft[field].join(", ")} onChange={e => change(field, e.target.value.split(",").map(s => s.trimStart()))} /></label>)}
      {([ ["projects", "Projects"], ["research", "Research contributions"] ] as const).map(([field, label]) => <div className="item-section" key={field}><h3>{label}</h3>{draft[field].map((item, i) => <div className="item-fields" key={i}><label className="editor-label">Title<input value={item.title} onChange={e => change(field, draft[field].map((v, n) => n === i ? { ...v, title: e.target.value } : v))} /></label><label className="editor-label">Description<textarea rows={3} value={item.description} onChange={e => change(field, draft[field].map((v, n) => n === i ? { ...v, description: e.target.value } : v))} /></label><label className="editor-label">Link (optional)<input type="url" value={item.url || ""} onChange={e => change(field, draft[field].map((v, n) => n === i ? { ...v, url: e.target.value || null } : v))} /></label><button type="button" className="text-button" onClick={() => change(field, draft[field].filter((_, n) => n !== i))}>Remove {field === "projects" ? "project" : "research"}</button></div>)}<button type="button" className="button secondary" onClick={() => change(field, [...draft[field], { title: "", description: "", url: null }])}>Add {field === "projects" ? "project" : "research"}</button></div>)}
      <div className="item-section"><h3>Links</h3>{draft.links.map((item, i) => <div className="item-fields" key={i}><label className="editor-label">Label<input value={item.label} onChange={e => change("links", draft.links.map((v, n) => n === i ? { ...v, label: e.target.value } : v))} /></label><label className="editor-label">URL<input type="url" value={item.url} onChange={e => change("links", draft.links.map((v, n) => n === i ? { ...v, url: e.target.value } : v))} /></label><button type="button" className="text-button" onClick={() => change("links", draft.links.filter((_, n) => n !== i))}>Remove link</button></div>)}<button type="button" className="button secondary" onClick={() => change("links", [...draft.links, { label: "", url: "" }])}>Add link</button></div>
      {([ ["showSchool", "Show school"], ["showGrade", "Show grade"], ["showLinks", "Show links"] ] as const).map(([field, label]) => <label className="check-row" key={field}><input type="checkbox" checked={draft.privacy[field]} onChange={e => change("privacy", { ...draft.privacy, [field]: e.target.checked })} />{label} when published</label>)}
      <button type="button" className="button" disabled={busy} onClick={() => void save()}>Save private draft</button>
    </section><p role="status" aria-live="polite">{busy ? "Working…" : message}</p>
  </div>;
}
