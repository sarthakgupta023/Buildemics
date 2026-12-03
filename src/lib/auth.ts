import "server-only";
import { createClient } from "@/lib/supabase/server";
export async function currentUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  return error ? null : data.user;
}
