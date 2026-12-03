import { z } from "zod";
const nullable = (limit: number) => z.string().max(limit).nullable();
const record = z.object({ title: z.string().max(150), description: z.string().max(3000), url: nullable(2048) });
export const generatedSchema = z.object({
  name: nullable(120), school: nullable(200), grade: nullable(40), headline: nullable(200), bio: nullable(5000),
  skills: z.array(z.string().max(80)).max(30), subjects: z.array(z.string().max(80)).max(30),
  projects: z.array(record).max(30), research: z.array(record).max(30),
  links: z.array(z.object({ label: z.string().max(80), url: z.string().max(2048) })).max(10),
  evidence: z.array(z.object({ claim: z.string().max(200), source: z.string().max(80), quote: z.string().max(400) })).max(30),
});
export type GeneratedProfile = z.infer<typeof generatedSchema>;
const str = { type: "string" };
const maybe = { type: ["string", "null"] };
const item = { type: "object", properties: { title: str, description: str, url: maybe }, required: ["title", "description", "url"] };
export const jsonSchema = { type: "object", properties: {
  name: maybe, school: maybe, grade: maybe, headline: maybe, bio: maybe,
  skills: { type: "array", items: str }, subjects: { type: "array", items: str },
  projects: { type: "array", items: item }, research: { type: "array", items: item },
  links: { type: "array", items: { type: "object", properties: { label: str, url: str }, required: ["label", "url"] } },
  evidence: { type: "array", items: { type: "object", properties: { claim: str, source: str, quote: str }, required: ["claim", "source", "quote"] } },
}, required: ["name", "school", "grade", "headline", "bio", "skills", "subjects", "projects", "research", "links", "evidence"] };
