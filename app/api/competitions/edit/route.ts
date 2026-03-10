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

  let body: {
    competition_id?: string;
    name?: string;
    date?: string;
    start_time?: string;
    end_time?: string;
    city?: string;
    address?: string;
    description?: string;
    dance_style?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const { competition_id, ...fields } = body;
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

  // Only update fields that were provided
  const updates: Record<string, unknown> = {};
  for (const key of ["name", "date", "start_time", "end_time", "city", "address", "description", "dance_style"] as const) {
    if (fields[key] !== undefined) updates[key] = fields[key];
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { success: false, error: "No fields to update." },
      { status: 400 }
    );
  }

  const { error: updateError } = await supabaseAdmin
    .from("competitions")
    .update(updates)
    .eq("id", competition_id);

  if (updateError) {
    return NextResponse.json(
      { success: false, error: "Failed to update competition." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
