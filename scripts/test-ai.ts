import { readFile } from "node:fs/promises";
import { extractPdf } from "../src/lib/ai/pdf";
import { generateProfile } from "../src/lib/ai/gemini";
import { redact } from "../src/lib/ai/privacy";

async function main() {
  const path = process.argv[2];
  if (!path) throw new Error("Provide a fictional PDF path");
  const result = await extractPdf(new Uint8Array(await readFile(path)));
  if (!result.text.includes("Mira Sample") || !result.text.includes("rainwater")) throw new Error("PDF extraction did not find sample content");
  if (redact("mira@example.com +1 202 555 0123 123 Maple Street").includes("mira@example.com")) throw new Error("Email redaction failed");
  console.log("Fictional PDF extraction and email filtering passed.");
  const profile = await generateProfile([{ label: "Fictional resume", text: result.text }]);
  if (JSON.stringify(profile).includes("mira@example.com")) throw new Error("Personal email was not filtered");
  console.log(JSON.stringify({ extraction: "passed", modelResponse: "validated", namePresent: !!profile.name, skillCount: profile.skills.length, projectCount: profile.projects.length, verifiedEvidenceCount: profile.evidence.length }));
}
main().catch(error => { console.error(error instanceof Error ? error.message : "AI test failed"); process.exitCode = 1; });
