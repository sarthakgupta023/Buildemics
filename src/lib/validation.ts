import { z } from "zod";
const text = (max: number) => z.string().trim().max(max);
const url = z.string().url().max(2048).refine(value => { const protocol = new URL(value).protocol; return protocol === "https:" || protocol === "http:"; }, "Use an HTTP or HTTPS URL");
const item = z.object({ title: text(150).min(1), description: text(3000), url: url.nullable() }).strict();
export const profileSchema = z.object({
  slug: z.string().min(3).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), name: text(120), school: text(200), grade: text(40), headline: text(200), bio: text(5000),
  skills: z.array(text(80).min(1)).max(30), subjects: z.array(text(80).min(1)).max(30),
  links: z.array(z.object({ label: text(80).min(1), url }).strict()).max(10),
  privacy: z.object({ showSchool: z.boolean(), showGrade: z.boolean(), showLinks: z.boolean() }).strict(),
  projects: z.array(item).max(30), research: z.array(item).max(30),
}).strict();
export const consentSchema = z.object({ consent: z.boolean() }).strict();
export const publishSchema = z.object({ approved: z.literal(true) }).strict();
export const profileSnapshotSchema = z.object({ name: text(120), school: text(200).nullable(), grade: text(40).nullable(), headline: text(200), bio: text(5000), skills: z.array(text(80)), subjects: z.array(text(80)), links: z.array(z.object({ label: text(80), url })), projects: z.array(item), research: z.array(item) });
