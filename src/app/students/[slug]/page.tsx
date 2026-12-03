import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { publicProfile } from "@/lib/profile";
import { ShareProfile } from "@/components/directory/share";
import { profileSnapshotSchema } from "@/lib/validation";
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  await connection();
  const result = await publicProfile((await params).slug);
  const parsed = profileSnapshotSchema.safeParse(result?.profile);
  if (!result || !parsed.success) return { title: "Profile not found | Buildemics", robots: { index: false } };
  return { title: `${parsed.data.name} | Buildemics`, description: parsed.data.headline || parsed.data.bio.slice(0, 160), alternates: { canonical: `/students/${encodeURIComponent(result.slug!)}` }, openGraph: { title: parsed.data.name, description: parsed.data.headline || parsed.data.bio.slice(0, 160), type: "profile", images: [`${(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "")}/students/${encodeURIComponent(result.slug!)}/social`] }, twitter: { card: "summary_large_image" } };
}

export default async function StudentPage({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const result = await publicProfile((await params).slug);
  const parsed = profileSnapshotSchema.safeParse(result?.profile);
  if (!result || !parsed.success) notFound();
  const p = parsed.data;
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const jsonLd = { "@context": "https://schema.org", "@type": "Person", name: p.name, url: `${base}/students/${encodeURIComponent(result.slug!)}`, description: p.bio || p.headline, knowsAbout: [...p.skills, ...p.subjects], ...(p.school ? { affiliation: { "@type": "EducationalOrganization", name: p.school } } : {}), ...(p.links.length ? { sameAs: p.links.map(link => link.url) } : {}) };
  return <main className="wrap student-page"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} /><Link href="/#directory-title" className="back-link">Directory</Link><header className="student-header"><div><p className="eyebrow">{result.isDemo ? (result.researcherVerified ? "FICTIONAL DEMO · DEMO RESEARCHER" : "FICTIONAL DEMONSTRATION PROFILE") : result.researcherVerified ? "BUILDEMICS RESEARCHER" : "STUDENT PROFILE"}</p><h1>{p.name}</h1><p className="student-headline">{p.headline}</p>{(p.school || p.grade) && <p className="student-academic">{[p.school, p.grade ? `Grade ${p.grade}` : null].filter(Boolean).join(" · ")}</p>}</div><ShareProfile name={p.name} /></header><div className="student-columns"><div>{p.bio && <section className="student-section"><h2>About</h2><p>{p.bio}</p></section>}{p.research.length > 0 && <section className="student-section"><h2>Research</h2>{p.research.map((item, i) => <article className="student-work" key={i}><h3>{item.title}</h3><p>{item.description}</p>{item.url && <a href={item.url} rel="noreferrer">View research</a>}</article>)}</section>}{p.projects.length > 0 && <section className="student-section"><h2>Projects</h2>{p.projects.map((item, i) => <article className="student-work" key={i}><h3>{item.title}</h3><p>{item.description}</p>{item.url && <a href={item.url} rel="noreferrer">View project</a>}</article>)}</section>}</div><aside>{p.skills.length > 0 && <section className="student-section"><h2>Skills</h2><div className="profile-tags">{p.skills.map(skill => <span key={skill}>{skill}</span>)}</div></section>}{p.subjects.length > 0 && <section className="student-section"><h2>Research interests</h2><p>{p.subjects.join(" · ")}</p></section>}{p.links.length > 0 && <section className="student-section"><h2>Links</h2>{p.links.map(link => <p key={link.url}><a href={link.url} rel="noreferrer">{link.label}</a></p>)}</section>}</aside></div></main>;
}
