import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabaseClient";

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  const jwt = authHeader.slice(7);

  // Validate token is active before attempting sign-out
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  // admin.signOut(jwt) revokes this session on Supabase's servers
  const { error } = await supabaseAdmin.auth.admin.signOut(jwt);

  if (error) {
    return NextResponse.json(
      { success: false, error: "Logout failed." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
