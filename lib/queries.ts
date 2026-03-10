import { supabaseAdmin } from "./supabaseAdmin";

/**
 * Returns { id, role } for the given Supabase auth user id, or null.
 * Used by every protected API route to verify identity and role.
 */
export async function getProfile(authUserId: string) {
  const { data } = await supabaseAdmin
    .from("profiles")
    .select("id, role")
    .eq("user_id", authUserId)
    .single();
  return data as { id: string; role: string } | null;
}
