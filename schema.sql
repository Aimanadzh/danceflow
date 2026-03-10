-- DanceFlow Database Schema
-- Run this in Supabase SQL Editor

-- ============================================================
-- PROFILES
-- ============================================================
CREATE TABLE profiles (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES auth.users(id),
  name          text NOT NULL,
  email         text NOT NULL,
  role          text NOT NULL CHECK (role IN ('dancer', 'organizer', 'studio_owner')),
  dance_style   text
);

-- ============================================================
-- COMPETITIONS
-- ============================================================
CREATE TABLE competitions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_id  uuid NOT NULL REFERENCES profiles(id),
  name          text NOT NULL,
  date          date NOT NULL,
  start_time    time NOT NULL,
  end_time      time NOT NULL,
  city          text NOT NULL,
  address       text NOT NULL,
  description   text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- COMPETITION REGISTRATIONS
-- ============================================================
CREATE TABLE competition_registrations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  competition_id  uuid NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
  dancer_id       uuid NOT NULL REFERENCES profiles(id),
  full_name       text NOT NULL,
  dance_style     text NOT NULL,
  email           text NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- STUDIO ROOMS
-- ============================================================
CREATE TABLE studio_rooms (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id        uuid NOT NULL REFERENCES profiles(id),
  name            text NOT NULL,
  description     text NOT NULL,
  price_per_hour  numeric NOT NULL,
  photo_url       text NOT NULL,
  city            text NOT NULL,
  address         text NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- STUDIO SLOTS
-- ============================================================
CREATE TABLE studio_slots (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id     uuid NOT NULL REFERENCES studio_rooms(id) ON DELETE CASCADE,
  start_time  time NOT NULL
);

-- ============================================================
-- STUDIO BOOKINGS
-- ============================================================
-- slot_id is nullable: when a slot is deleted, existing bookings
-- remain valid until their date passes (as per Feature 4 spec).
CREATE TABLE studio_bookings (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_id     uuid REFERENCES studio_slots(id) ON DELETE SET NULL,
  dancer_id   uuid NOT NULL REFERENCES profiles(id),
  date        date NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (slot_id, date)
);
