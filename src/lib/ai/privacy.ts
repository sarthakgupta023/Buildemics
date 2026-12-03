// Conservative best-effort filtering. Students must still review all generated content.
export function redact(value: string): string {
  return value
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[removed]")
    .replace(/(?:\+?\d[\d(). -]{7,}\d)/g, "[removed]")
    .replace(/\b\d{1,6}\s+[\w.'-]+(?:\s+[\w.'-]+){0,5}\s+(?:street|st\.?|road|rd\.?|avenue|ave\.?|lane|ln\.?|drive|dr\.?|boulevard|blvd\.?|court|ct\.?)\b[^\n,;]*/gi, "[removed]")
    .replace(/\b(?:home address|address)\s*:\s*[^\n]+/gi, "[removed]");
}
export function safeUrl(value: string | null, sources: string): string | null {
  if (!value || !sources.includes(value) || redact(value) !== value) return null;
  try { if (redact(decodeURIComponent(value)) !== decodeURIComponent(value)) return null; const url = new URL(value); return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password ? url.toString() : null; } catch { return null; }
}
