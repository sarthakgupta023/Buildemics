"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
const credentials = z.object({ email: z.string().trim().email().max(254), password: z.string().min(8).max(128) });
export async function authenticate(form: FormData) {
  const parsed = credentials.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) redirect("/login?message=invalid");
  const supabase = await createClient();
  const mode = form.get("mode");
  if (mode === "signup") {
    const origin = process.env.NEXT_PUBLIC_SITE_URL;
    if (!origin) throw new Error("NEXT_PUBLIC_SITE_URL is required for signup");
    const { data, error } = await supabase.auth.signUp({ ...parsed.data, options: { emailRedirectTo: `${origin}/auth/callback` } });
    if (error) redirect("/login?message=auth-error");
    if (data.session) redirect("/dashboard");
    redirect("/login?message=check-email");
  }
  if (mode !== "login") redirect("/login?message=invalid");
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) redirect("/login?message=auth-error");
  redirect("/dashboard");
}
export async function googleSignIn() {
  if (process.env.ENABLE_GOOGLE_OAUTH !== "true") redirect("/login");
  const supabase = await createClient();
  const origin = process.env.NEXT_PUBLIC_SITE_URL;
  if (!origin) throw new Error("NEXT_PUBLIC_SITE_URL is required for OAuth");
  const { data, error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${origin}/auth/callback` } });
  if (error || !data.url) redirect("/login?message=auth-error");
  redirect(data.url);
}
export async function logout() {
  // Server Actions verify the request origin; reading headers also makes the request dynamic.
  await headers();
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
