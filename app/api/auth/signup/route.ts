import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import type { Role } from "@/types/database";

const VALID_ROLES: Role[] = ["dancer", "organizer", "studio_owner"];

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const { email, password, name, role, dance_style } = body as {
    email?: string;
    password?: string;
    name?: string;
    role?: string;
    dance_style?: string;
  };

  if (!email || !password || !name || !role) {
    return NextResponse.json(
      { success: false, error: "Missing required fields." },
      { status: 400 }
    );
  }

  if (!VALID_ROLES.includes(role as Role)) {
    return NextResponse.json(
      { success: false, error: "Invalid role." },
      { status: 400 }
    );
  }

  // Create auth user — email_confirm: true bypasses email verification (per spec)
  const { data: authData, error: authError } =
    await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

  if (authError || !authData.user) {
    return NextResponse.json(
      { success: false, error: authError?.message ?? "Signup failed." },
      { status: 400 }
    );
  }

  // Insert profile row using admin client (bypasses RLS)
  const { error: profileError } = await supabaseAdmin.from("profiles").insert({
    user_id: authData.user.id,
    name,
    email,
    role,
    dance_style: role === "dancer" ? (dance_style ?? null) : null,
  });

  if (profileError) {
    // Roll back the auth user so the account is not left in a broken state
    await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
    return NextResponse.json(
      { success: false, error: "Failed to create profile." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
