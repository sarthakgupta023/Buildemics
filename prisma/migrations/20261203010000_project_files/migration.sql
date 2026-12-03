UPDATE storage.buckets SET allowed_mime_types = ARRAY['application/pdf', 'text/plain'] WHERE id = 'student-uploads';
