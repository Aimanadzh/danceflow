import { supabaseAdmin } from "./supabaseClient";

/**
 * Extracts and validates the Bearer JWT from the Authorization header.
 * Returns the authenticated Supabase user, or null if missing/invalid.
 *
 * Usage in protected API routes:
 *   const user = await getSessionUser(req);
 *   if (!user) return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
 */
export async function getSessionUser(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;

  const jwt = authHeader.slice(7);
  const {
    data: { user },
    error,
  } = await supabaseAdmin.auth.getUser(jwt);

  if (error || !user) return null;
  return user;
}
