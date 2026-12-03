// Explicitly invoked only. Creates labeled fictional users through Supabase Auth Admin.
import { createClient } from '@supabase/supabase-js';
import { PrismaClient } from '@prisma/client';
import { randomBytes } from 'node:crypto';
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const domain = process.env.DEMO_SEED_EMAIL_DOMAIN || 'example.com';
if (!key || !projectUrl || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)) { console.error('Set SUPABASE_SERVICE_ROLE_KEY and NEXT_PUBLIC_SUPABASE_URL; DEMO_SEED_EMAIL_DOMAIN must be a valid controlled domain if set.'); process.exit(1); }
const url = new URL(process.env.DATABASE_URL); if (url.port === '6543' && !url.searchParams.has('pgbouncer')) url.searchParams.set('pgbouncer','true');
const db = new PrismaClient({ datasourceUrl: url.toString() });
const auth = createClient(projectUrl, key, { auth: { persistSession:false, autoRefreshToken:false } });
// All people, schools, projects, and verification flags below are fictional.
const demos = [
 ['aanya-rao','Aanya Rao','Meridian Learning School','11','Exploring machine learning for environmental data','Artificial intelligence','Python','Built a classifier to explore patterns in open rainfall records.','Compared simple classification approaches for small environmental datasets.',true],
 ['dev-mehta','Dev Mehta','Northbridge Academy','10','Designing small robots for everyday problems','Robotics','Arduino','Prototyped a line-following robot with adjustable sensor thresholds.','Investigated how surface and lighting affect sensor readings.',true],
 ['ira-kapoor','Ira Kapoor','Cedar Valley School','12','Studying local climate patterns through data','Climate science','Data analysis','Created an interactive chart of fictional neighbourhood temperatures.','Explored ways to visualise seasonal temperature variation.',true],
 ['kabir-shah','Kabir Shah','Harbour Grove School','11','Curious about biology and computational methods','Biotechnology','R','Built a small visual guide to public biological sequence formats.','Reviewed computational approaches used to compare sequences.',false],
 ['maya-iyer','Maya Iyer','Pinecrest Learning Centre','10','Finding patterns in mathematics and computation','Mathematics','Mathematical modelling','Created an interactive exploration of geometric tilings.','Studied the relationship between symmetry and tessellation.',false],
 ['neel-joshi','Neel Joshi','Willow Ridge Academy','12','Investigating practical renewable energy systems','Renewable energy','Experimental design','Designed a classroom model for comparing solar panel angles.','Explored the effect of tilt on simulated solar collection.',true],
 ['sana-khan','Sana Khan','Westfield School','11','Examining economic questions with simple models','Economics','Statistics','Built a spreadsheet model to compare household energy scenarios.','Examined how assumptions affect estimates in a simple economic model.',false],
 ['arjun-sen','Arjun Sen','Lakeside Academy','12','Connecting design and accessible healthcare technology','Healthcare technology','Prototyping','Sketched an accessible medication reminder interface.','Explored how interface choices can improve readability.',false],
 ['leela-nair','Leela Nair','Oakfield School','10','Exploring biodiversity through careful observation','Ecology','Field observation','Designed a fictional pollinator observation journal.','Compared approaches to recording urban biodiversity observations.',false],
 ['zoya-patel','Zoya Patel','Riverbend School','11','Thinking about language, data and community','Linguistics','Qualitative research','Made a small interactive map of fictional language survey responses.','Studied ethical ways to design a community language survey.',false],
];
async function main() {
 let page=1, users=[];
 while (true) { const {data,error}=await auth.auth.admin.listUsers({page,perPage:1000}); if(error)throw new Error('Could not list demo accounts'); users.push(...data.users); if(data.users.length<1000)break; page++; }
 for (const [slug,name,school,grade,headline,subject,skill,project,research,featured] of demos) {
  const email=`directory-demo-${slug}@${domain}`;
  let user=users.find(u=>u.email?.toLowerCase()===email.toLowerCase());
  if(user && user.user_metadata?.buildemics_fictional_demo !== true) throw new Error(`Refusing to touch unmarked account for ${slug}`);
  if(!user) { const result=await auth.auth.admin.createUser({email,password:randomBytes(32).toString('base64url'),email_confirm:true,user_metadata:{buildemics_fictional_demo:true}}); if(result.error || !result.data.user)throw new Error(`Could not create demo account ${slug}: ${result.error?.code || result.error?.status || "unknown error"}`); user=result.data.user; }
  const existing=await db.studentProfile.findUnique({where:{userId:user.id}});
  if(existing && !existing.isDemo) throw new Error(`Refusing to replace a non-demo profile for ${slug}`);
  if(existing) { console.log(`Fictional profile already exists: ${slug}`); continue; }
  const publishedSlug=`demo-${slug}`;
  const profileData={name,school,grade,headline,bio:`Fictional demonstration profile. ${headline}.`,skills:[skill],subjects:[subject],links:[],projects:[{title:project.split(' ').slice(0,5).join(' '),description:project,url:null}],research:[{title:`Exploring ${subject}`,description:research,url:null}]};
  await db.user.upsert({where:{id:user.id},create:{id:user.id,email},update:{}});
  await db.studentProfile.upsert({where:{userId:user.id},create:{userId:user.id,slug:publishedSlug,publishedSlug,name,school,grade,headline,bio:profileData.bio,skills:profileData.skills,subjects:profileData.subjects,links:[],consent:true,published:true,researcherVerified:featured,isDemo:true,publishedSnapshot:profileData,publishedAt:new Date(),privacy:{create:{showSchool:true,showGrade:true}}},update:{slug:publishedSlug,publishedSlug,name,school,grade,headline,bio:profileData.bio,skills:profileData.skills,subjects:profileData.subjects,links:[],consent:true,published:true,researcherVerified:featured,isDemo:true,publishedSnapshot:profileData,publishedAt:new Date()}});
  console.log(`Seeded fictional profile: ${slug}`);
 }
}
main().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>db.$disconnect());
