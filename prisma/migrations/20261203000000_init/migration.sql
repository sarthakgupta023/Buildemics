CREATE TABLE "User" ("id" UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, "email" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL);
CREATE TABLE "StudentProfile" ("id" UUID PRIMARY KEY, "userId" UUID NOT NULL UNIQUE REFERENCES "User"("id") ON DELETE CASCADE, "slug" TEXT NOT NULL UNIQUE, "publishedSlug" TEXT UNIQUE, "name" TEXT NOT NULL DEFAULT '', "school" TEXT NOT NULL DEFAULT '', "grade" TEXT NOT NULL DEFAULT '', "headline" TEXT NOT NULL DEFAULT '', "bio" TEXT NOT NULL DEFAULT '', "skills" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[], "subjects" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[], "links" JSONB NOT NULL DEFAULT '[]', "consent" BOOLEAN NOT NULL DEFAULT false, "published" BOOLEAN NOT NULL DEFAULT false, "researcherVerified" BOOLEAN NOT NULL DEFAULT false, "publishedSnapshot" JSONB, "publishedAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL);
CREATE TABLE "ProfilePrivacy" ("profileId" UUID PRIMARY KEY REFERENCES "StudentProfile"("id") ON DELETE CASCADE, "showSchool" BOOLEAN NOT NULL DEFAULT false, "showGrade" BOOLEAN NOT NULL DEFAULT true, "showLinks" BOOLEAN NOT NULL DEFAULT true);
CREATE TABLE "Project" ("id" UUID PRIMARY KEY, "profileId" UUID NOT NULL REFERENCES "StudentProfile"("id") ON DELETE CASCADE, "title" TEXT NOT NULL, "description" TEXT NOT NULL DEFAULT '', "url" TEXT, "position" INTEGER NOT NULL DEFAULT 0, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL);
CREATE TABLE "Research" ("id" UUID PRIMARY KEY, "profileId" UUID NOT NULL REFERENCES "StudentProfile"("id") ON DELETE CASCADE, "title" TEXT NOT NULL, "description" TEXT NOT NULL DEFAULT '', "url" TEXT, "position" INTEGER NOT NULL DEFAULT 0, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL);
CREATE TABLE "Upload" ("id" UUID PRIMARY KEY, "profileId" UUID NOT NULL REFERENCES "StudentProfile"("id") ON DELETE CASCADE, "storagePath" TEXT NOT NULL UNIQUE, "filename" TEXT NOT NULL, "contentType" TEXT NOT NULL, "size" INTEGER NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX "StudentProfile_consent_published_researcherVerified_idx" ON "StudentProfile"("consent", "published", "researcherVerified");
CREATE INDEX "Project_profileId_position_idx" ON "Project"("profileId", "position");
CREATE INDEX "Research_profileId_position_idx" ON "Research"("profileId", "position");
CREATE INDEX "Upload_profileId_idx" ON "Upload"("profileId");
-- No browser/API role can access private application tables through PostgREST.
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StudentProfile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProfilePrivacy" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Project" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Research" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Upload" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "User", "StudentProfile", "ProfilePrivacy", "Project", "Research", "Upload" FROM anon, authenticated;
-- Objects are private. Object names start with the authenticated user's UUID.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES ('student-uploads', 'student-uploads', false, 10485760, ARRAY['application/pdf']) ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = 10485760, allowed_mime_types = ARRAY['application/pdf'];
CREATE POLICY "Owners read student uploads" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'student-uploads' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY "Owners insert student uploads" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'student-uploads' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY "Owners delete student uploads" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'student-uploads' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
