import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getProfile } from "@/lib/queries";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  const profile = await getProfile(user.id);
  if (!profile) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  if (profile.role !== "dancer") {
    return NextResponse.json(
      { success: false, error: "Forbidden." },
      { status: 403 }
    );
  }

  let body: { registration_id?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const { registration_id } = body;
  if (!registration_id) {
    return NextResponse.json(
      { success: false, error: "Missing required fields." },
      { status: 400 }
    );
  }

  // Verify the registration belongs to this dancer
  const { data: registration, error: fetchError } = await supabaseAdmin
    .from("competition_registrations")
    .select("dancer_id")
    .eq("id", registration_id)
    .single();

  if (fetchError || !registration) {
    return NextResponse.json(
      { success: false, error: "Registration not found." },
      { status: 404 }
    );
  }

  if (registration.dancer_id !== profile.id) {
    return NextResponse.json(
      { success: false, error: "Forbidden." },
      { status: 403 }
    );
  }

  const { error: deleteError } = await supabaseAdmin
    .from("competition_registrations")
    .delete()
    .eq("id", registration_id);

  if (deleteError) {
    return NextResponse.json(
      { success: false, error: "Failed to unregister." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
