-- Add dance_style column to competitions table
ALTER TABLE competitions ADD COLUMN IF NOT EXISTS dance_style text;

-- Allow studio owners to read profiles of dancers who booked their rooms.
-- The existing policy only lets users read their own profile, so booking
-- names show as "Unknown". This policy adds read access for that use-case.
CREATE POLICY "profiles: studio_owner reads booking dancers"
  ON profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM studio_bookings sb
      JOIN studio_slots   ss ON ss.id  = sb.slot_id
      JOIN studio_rooms   sr ON sr.id  = ss.room_id
      WHERE sb.dancer_id = profiles.id
        AND sr.owner_id  = (SELECT p2.id FROM profiles p2 WHERE p2.user_id = auth.uid())
    )
  );