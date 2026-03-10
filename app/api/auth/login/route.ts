import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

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

  const { email, password } = body as { email?: string; password?: string };

  if (!email || !password) {
    return NextResponse.json(
      { success: false, error: "Missing required fields." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.session) {
    return NextResponse.json(
      { success: false, error: "Invalid credentials." },
      { status: 400 }
    );
  }

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("id, role, dance_style")
    .eq("user_id", data.session.user.id)
    .single();

  if (!profile) {
    return NextResponse.json(
      { success: false, error: "Profile not found." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    session: data.session,
    role: profile.role,
    profile_id: profile.id,
    dance_style: profile.dance_style ?? "",
  });
}
