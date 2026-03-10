import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getProfile } from "@/lib/queries";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

const BUCKET = "studio-photos";

export async function POST(req: NextRequest) {
  // Auth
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

  if (profile.role !== "studio_owner") {
    return NextResponse.json(
      { success: false, error: "Forbidden." },
      { status: 403 }
    );
  }

  // Parse multipart form
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid form data." },
      { status: 400 }
    );
  }

  const name = formData.get("name") as string | null;
  const description = formData.get("description") as string | null;
  const price_per_hour = formData.get("price_per_hour") as string | null;
  const city = formData.get("city") as string | null;
  const address = formData.get("address") as string | null;
  const photo = formData.get("photo") as File | null;

  if (!name || !description || !price_per_hour || !city || !address || !photo) {
    return NextResponse.json(
      { success: false, error: "Missing required fields." },
      { status: 400 }
    );
  }

  // Upload photo to Supabase Storage
  const ext = photo.name.split(".").pop() ?? "jpg";
  const storagePath = `rooms/${crypto.randomUUID()}.${ext}`;
  const bytes = await photo.arrayBuffer();

  const { error: uploadError } = await supabaseAdmin.storage
    .from(BUCKET)
    .upload(storagePath, bytes, { contentType: photo.type, upsert: false });

  if (uploadError) {
    return NextResponse.json(
      { success: false, error: "Photo upload failed." },
      { status: 500 }
    );
  }

  const { data: urlData } = supabaseAdmin.storage
    .from(BUCKET)
    .getPublicUrl(storagePath);

  // Insert room row
  const { error: insertError } = await supabaseAdmin
    .from("studio_rooms")
    .insert({
      owner_id: profile.id,
      name,
      description,
      price_per_hour: parseFloat(price_per_hour),
      city,
      address,
      photo_url: urlData.publicUrl,
    });

  if (insertError) {
    // Roll back the uploaded photo so storage stays clean
    await supabaseAdmin.storage.from(BUCKET).remove([storagePath]);
    return NextResponse.json(
      { success: false, error: "Failed to create room." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
