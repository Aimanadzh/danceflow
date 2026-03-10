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

  if (profile.role !== "organizer") {
    return NextResponse.json(
      { success: false, error: "Forbidden." },
      { status: 403 }
    );
  }

  let body: { competition_id?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const { competition_id } = body;
  if (!competition_id) {
    return NextResponse.json(
      { success: false, error: "Missing required fields." },
      { status: 400 }
    );
  }

  // Verify ownership
  const { data: competition, error: fetchError } = await supabaseAdmin
    .from("competitions")
    .select("organizer_id")
    .eq("id", competition_id)
    .single();

  if (fetchError || !competition) {
    return NextResponse.json(
      { success: false, error: "Competition not found." },
      { status: 404 }
    );
  }

  if (competition.organizer_id !== profile.id) {
    return NextResponse.json(
      { success: false, error: "Forbidden." },
      { status: 403 }
    );
  }

  // Registrations cascade-delete via FK constraint on competition_id
  const { error: deleteError } = await supabaseAdmin
    .from("competitions")
    .delete()
    .eq("id", competition_id);

  if (deleteError) {
    return NextResponse.json(
      { success: false, error: "Failed to delete competition." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
