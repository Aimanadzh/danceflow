-- ============================================================
-- DanceFlow — Row Level Security Policies
-- Run this in the Supabase SQL Editor after schema.sql
-- ============================================================


-- ============================================================
-- ENABLE RLS ON ALL TABLES
-- ============================================================

ALTER TABLE profiles                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE competitions              ENABLE ROW LEVEL SECURITY;
ALTER TABLE competition_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_rooms              ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_slots              ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_bookings           ENABLE ROW LEVEL SECURITY;


-- ============================================================
-- HELPER: reusable expression to get the caller's profile id
--   (SELECT id FROM profiles WHERE user_id = auth.uid())
-- This avoids joins and is inlined per-policy below.
-- ============================================================


-- ============================================================
-- PROFILES
-- Rules:
--   SELECT  — own row only (used by login page to get role)
--   INSERT  — blocked on client; done by service role in API
--   UPDATE  — blocked (roles are immutable per spec)
--   DELETE  — blocked
-- ============================================================

CREATE POLICY "profiles: owner can read own"
  ON profiles
  FOR SELECT
  USING (user_id = auth.uid());


-- ============================================================
-- COMPETITIONS
-- Rules:
--   SELECT  — public (competitions listing is open to everyone)
--   INSERT  — authenticated organizers only
--   UPDATE  — organizer who owns the competition
--   DELETE  — organizer who owns the competition
-- ============================================================

CREATE POLICY "competitions: public read"
  ON competitions
  FOR SELECT
  USING (true);

CREATE POLICY "competitions: organizer insert"
  ON competitions
  FOR INSERT
  WITH CHECK (
    (SELECT role FROM profiles WHERE user_id = auth.uid()) = 'organizer'
  );

CREATE POLICY "competitions: organizer update own"
  ON competitions
  FOR UPDATE
  USING (
    organizer_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "competitions: organizer delete own"
  ON competitions
  FOR DELETE
  USING (
    organizer_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );


-- ============================================================
-- COMPETITION REGISTRATIONS
-- Rules:
--   SELECT  — dancer sees own registrations
--             organizer sees registrations for their competitions
--   INSERT  — authenticated dancer, for themselves
--   DELETE  — dancer who owns the registration
-- ============================================================

CREATE POLICY "registrations: dancer reads own"
  ON competition_registrations
  FOR SELECT
  USING (
    dancer_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "registrations: organizer reads for own competitions"
  ON competition_registrations
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM competitions c
      WHERE c.id = competition_id
        AND c.organizer_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
    )
  );

CREATE POLICY "registrations: dancer insert"
  ON competition_registrations
  FOR INSERT
  WITH CHECK (
    dancer_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
    AND (SELECT role FROM profiles WHERE user_id = auth.uid()) = 'dancer'
  );

CREATE POLICY "registrations: dancer delete own"
  ON competition_registrations
  FOR DELETE
  USING (
    dancer_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );


-- ============================================================
-- STUDIO ROOMS
-- Rules:
--   SELECT  — public (studio listing is open to everyone)
--   INSERT  — authenticated studio_owner, must be own owner_id
--   UPDATE  — studio_owner who owns the room
--   DELETE  — studio_owner who owns the room
-- ============================================================

CREATE POLICY "studio_rooms: public read"
  ON studio_rooms
  FOR SELECT
  USING (true);

CREATE POLICY "studio_rooms: owner insert"
  ON studio_rooms
  FOR INSERT
  WITH CHECK (
    owner_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
    AND (SELECT role FROM profiles WHERE user_id = auth.uid()) = 'studio_owner'
  );

CREATE POLICY "studio_rooms: owner update own"
  ON studio_rooms
  FOR UPDATE
  USING (
    owner_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "studio_rooms: owner delete own"
  ON studio_rooms
  FOR DELETE
  USING (
    owner_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );


-- ============================================================
-- STUDIO SLOTS
-- Rules:
--   SELECT  — public (needed to show available slots)
--   INSERT  — studio_owner who owns the room the slot belongs to
--   DELETE  — studio_owner who owns the room
-- ============================================================

CREATE POLICY "studio_slots: public read"
  ON studio_slots
  FOR SELECT
  USING (true);

CREATE POLICY "studio_slots: owner insert"
  ON studio_slots
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM studio_rooms sr
      WHERE sr.id = room_id
        AND sr.owner_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
    )
  );

CREATE POLICY "studio_slots: owner delete"
  ON studio_slots
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1
      FROM studio_rooms sr
      WHERE sr.id = room_id
        AND sr.owner_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
    )
  );


-- ============================================================
-- STUDIO BOOKINGS
-- Rules:
--   SELECT  — dancer sees own bookings
--             studio_owner sees bookings for slots in their rooms
--   INSERT  — authenticated dancer, for themselves
--   DELETE  — dancer who owns the booking (cancellation)
-- ============================================================

CREATE POLICY "studio_bookings: dancer reads own"
  ON studio_bookings
  FOR SELECT
  USING (
    dancer_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "studio_bookings: owner reads for own rooms"
  ON studio_bookings
  FOR SELECT
  USING (
    slot_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM studio_slots ss
      JOIN studio_rooms sr ON sr.id = ss.room_id
      WHERE ss.id = slot_id
        AND sr.owner_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
    )
  );

CREATE POLICY "studio_bookings: dancer insert"
  ON studio_bookings
  FOR INSERT
  WITH CHECK (
    dancer_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
    AND (SELECT role FROM profiles WHERE user_id = auth.uid()) = 'dancer'
  );

CREATE POLICY "studio_bookings: dancer delete own"
  ON studio_bookings
  FOR DELETE
  USING (
    dancer_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );
