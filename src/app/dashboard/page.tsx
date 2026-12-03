import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { logout } from "@/app/login/actions";
import { currentUser } from "@/lib/auth";
import { ensureProfile } from "@/lib/profile";
import { Publication } from "@/components/profile/publication";
import { ProfileEditor } from "@/components/profile/editor";
import { z } from "zod";
export const instant = false;

export default async function Dashboard() {
  await connection();
  const user = await currentUser();
  if (!user) redirect("/login");
  const profile = await ensureProfile(user);
  const links = z.array(z.object({ label: z.string(), url: z.string() })).catch([]).parse(profile.links);
  const initial = { slug: profile.slug, name: profile.name, school: profile.school, grade: profile.grade, headline: profile.headline, bio: profile.bio, skills: profile.skills, subjects: profile.subjects, links, projects: profile.projects.map(({ title, description, url }) => ({ title, description, url })), research: profile.research.map(({ title, description, url }) => ({ title, description, url })), privacy: { showSchool: profile.privacy?.showSchool ?? false, showGrade: profile.privacy?.showGrade ?? true, showLinks: profile.privacy?.showLinks ?? true } };
  return <main className="wrap auth-page"><p className="eyebrow">YOUR ACCOUNT</p><h1>Your profile</h1><p>Manage your private draft and decide when it can be shared.</p><div className="dashboard-panel"><p><strong>Draft:</strong> {profile.name || "Untitled profile"}</p><p><strong>Consent:</strong> {profile.consent ? "Granted" : "Not granted"}</p><p><strong>Publication:</strong> {profile.published && profile.consent ? "Published" : "Private"}</p><Link href="/">View directory</Link></div><Publication initialConsent={profile.consent} initialPublished={profile.published} publishedSlug={profile.publishedSlug} /><ProfileEditor initial={initial} initialUploads={profile.uploads.map(({ id, filename }) => ({ id, filename }))} /><form action={logout}><button className="button secondary">Sign out</button></form></main>;
}
