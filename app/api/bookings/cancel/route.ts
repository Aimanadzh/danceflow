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

  let body: { booking_id?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const { booking_id } = body;
  if (!booking_id) {
    return NextResponse.json(
      { success: false, error: "Missing required fields." },
      { status: 400 }
    );
  }

  // Verify the booking belongs to this dancer
  const { data: booking, error: bookingError } = await supabaseAdmin
    .from("studio_bookings")
    .select("dancer_id")
    .eq("id", booking_id)
    .single();

  if (bookingError || !booking) {
    return NextResponse.json(
      { success: false, error: "Booking not found." },
      { status: 404 }
    );
  }

  if (booking.dancer_id !== profile.id) {
    return NextResponse.json(
      { success: false, error: "Forbidden." },
      { status: 403 }
    );
  }

  const { error: deleteError } = await supabaseAdmin
    .from("studio_bookings")
    .delete()
    .eq("id", booking_id);

  if (deleteError) {
    return NextResponse.json(
      { success: false, error: "Failed to cancel booking." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
