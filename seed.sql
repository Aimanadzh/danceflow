-- DanceFlow Seed Data
-- Run this in Supabase SQL Editor AFTER:
--   1. schema.sql has been applied
--   2. Auth users have been created manually in Supabase Auth dashboard:
--        dancer@test.com     / test1234
--        owner@test.com      / test1234
--        organizer@test.com  / test1234

DO $$
DECLARE
  -- Profile IDs
  v_dancer_id    uuid;
  v_owner_id     uuid;
  v_organizer_id uuid;

  -- Room IDs
  v_room_1a uuid;  -- Bishkek · Studio Alpha · Mirror Hall
  v_room_1b uuid;  -- Bishkek · Studio Alpha · Black Box
  v_room_2a uuid;  -- Osh · Studio Beta · Grand Hall
  v_room_2b uuid;  -- Osh · Studio Beta · Compact Studio

  -- Slot IDs — Room 1A
  v_slot_1a_09 uuid; v_slot_1a_10 uuid; v_slot_1a_11 uuid;
  v_slot_1a_12 uuid; v_slot_1a_13 uuid;

  -- Slot IDs — Room 1B
  v_slot_1b_09 uuid; v_slot_1b_10 uuid; v_slot_1b_11 uuid;
  v_slot_1b_12 uuid; v_slot_1b_13 uuid;

  -- Slot IDs — Room 2A
  v_slot_2a_09 uuid; v_slot_2a_10 uuid; v_slot_2a_11 uuid;
  v_slot_2a_12 uuid; v_slot_2a_13 uuid;

  -- Slot IDs — Room 2B
  v_slot_2b_09 uuid; v_slot_2b_10 uuid; v_slot_2b_11 uuid;
  v_slot_2b_12 uuid; v_slot_2b_13 uuid;

  -- Competition IDs
  v_comp_past     uuid;
  v_comp_today    uuid;
  v_comp_future_1 uuid;  -- Bishkek 10:00–12:00 · dancer IS registered → used to test conflict
  v_comp_future_2 uuid;  -- Bishkek 11:00–13:00 · overlaps future_1  → registration must be blocked
  v_comp_future_3 uuid;  -- Osh     09:00–17:00 · no conflict         → registration must succeed

BEGIN

  -- ============================================================
  -- PROFILES
  -- user_id is resolved from auth.users by email.
  -- ============================================================
  INSERT INTO profiles (user_id, name, email, role, dance_style)
  VALUES (
    (SELECT id FROM auth.users WHERE email = 'dancer@test.com'),
    'Alex Dancer', 'dancer@test.com', 'dancer', 'Hip-hop'
  )
  RETURNING id INTO v_dancer_id;

  INSERT INTO profiles (user_id, name, email, role)
  VALUES (
    (SELECT id FROM auth.users WHERE email = 'owner@test.com'),
    'Sam Owner', 'owner@test.com', 'studio_owner'
  )
  RETURNING id INTO v_owner_id;

  INSERT INTO profiles (user_id, name, email, role)
  VALUES (
    (SELECT id FROM auth.users WHERE email = 'organizer@test.com'),
    'Jordan Organizer', 'organizer@test.com', 'organizer'
  )
  RETURNING id INTO v_organizer_id;

  -- ============================================================
  -- STUDIO ROOMS — Bishkek (Studio Alpha)
  -- ============================================================
  INSERT INTO studio_rooms (owner_id, name, description, price_per_hour, photo_url, city, address)
  VALUES (
    v_owner_id,
    'Alpha — Mirror Hall',
    'Large mirrored rehearsal hall with sprung floor. Ideal for all dance styles.',
    800,
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800',
    'Bishkek',
    'Chui Ave 10, Bishkek'
  )
  RETURNING id INTO v_room_1a;

  INSERT INTO studio_rooms (owner_id, name, description, price_per_hour, photo_url, city, address)
  VALUES (
    v_owner_id,
    'Alpha — Black Box',
    'Intimate black-walled studio for contemporary and experimental work.',
    600,
    'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800',
    'Bishkek',
    'Chui Ave 10, Bishkek'
  )
  RETURNING id INTO v_room_1b;

  -- ============================================================
  -- STUDIO ROOMS — Osh (Studio Beta)
  -- ============================================================
  INSERT INTO studio_rooms (owner_id, name, description, price_per_hour, photo_url, city, address)
  VALUES (
    v_owner_id,
    'Beta — Grand Hall',
    'Spacious hall with high ceilings and a professional sound system.',
    1000,
    'https://images.unsplash.com/photo-1504609773096-104ff2c73ba4?w=800',
    'Osh',
    'Kurmanjan Datka St 12, Osh'
  )
  RETURNING id INTO v_room_2a;

  INSERT INTO studio_rooms (owner_id, name, description, price_per_hour, photo_url, city, address)
  VALUES (
    v_owner_id,
    'Beta — Compact Studio',
    'Cozy studio perfect for solo practice and small group sessions.',
    500,
    'https://images.unsplash.com/photo-1545987796-200677ee1011?w=800',
    'Osh',
    'Kurmanjan Datka St 12, Osh'
  )
  RETURNING id INTO v_room_2b;

  -- ============================================================
  -- SLOTS — Room 1A (Bishkek · Mirror Hall)
  -- ============================================================
  INSERT INTO studio_slots (room_id, start_time) VALUES (v_room_1a, '09:00') RETURNING id INTO v_slot_1a_09;
  INSERT INTO studio_slots (room_id, start_time) VALUES (v_room_1a, '10:00') RETURNING id INTO v_slot_1a_10;
  INSERT INTO studio_slots (room_id, start_time) VALUES (v_room_1a, '11:00') RETURNING id INTO v_slot_1a_11;
  INSERT INTO studio_slots (room_id, start_time) VALUES (v_room_1a, '12:00') RETURNING id INTO v_slot_1a_12;
  INSERT INTO studio_slots (room_id, start_time) VALUES (v_room_1a, '13:00') RETURNING id INTO v_slot_1a_13;

  -- ============================================================
  -- SLOTS — Room 1B (Bishkek · Black Box)
  -- ============================================================
  INSERT INTO studio_slots (room_id, start_time) VALUES (v_room_1b, '09:00') RETURNING id INTO v_slot_1b_09;
  INSERT INTO studio_slots (room_id, start_time) VALUES (v_room_1b, '10:00') RETURNING id INTO v_slot_1b_10;
  INSERT INTO studio_slots (room_id, start_time) VALUES (v_room_1b, '11:00') RETURNING id INTO v_slot_1b_11;
  INSERT INTO studio_slots (room_id, start_time) VALUES (v_room_1b, '12:00') RETURNING id INTO v_slot_1b_12;
  INSERT INTO studio_slots (room_id, start_time) VALUES (v_room_1b, '13:00') RETURNING id INTO v_slot_1b_13;

  -- ============================================================
  -- SLOTS — Room 2A (Osh · Grand Hall)
  -- ============================================================
  INSERT INTO studio_slots (room_id, start_time) VALUES (v_room_2a, '09:00') RETURNING id INTO v_slot_2a_09;
  INSERT INTO studio_slots (room_id, start_time) VALUES (v_room_2a, '10:00') RETURNING id INTO v_slot_2a_10;
  INSERT INTO studio_slots (room_id, start_time) VALUES (v_room_2a, '11:00') RETURNING id INTO v_slot_2a_11;
  INSERT INTO studio_slots (room_id, start_time) VALUES (v_room_2a, '12:00') RETURNING id INTO v_slot_2a_12;
  INSERT INTO studio_slots (room_id, start_time) VALUES (v_room_2a, '13:00') RETURNING id INTO v_slot_2a_13;

  -- ============================================================
  -- SLOTS — Room 2B (Osh · Compact Studio)
  -- ============================================================
  INSERT INTO studio_slots (room_id, start_time) VALUES (v_room_2b, '09:00') RETURNING id INTO v_slot_2b_09;
  INSERT INTO studio_slots (room_id, start_time) VALUES (v_room_2b, '10:00') RETURNING id INTO v_slot_2b_10;
  INSERT INTO studio_slots (room_id, start_time) VALUES (v_room_2b, '11:00') RETURNING id INTO v_slot_2b_11;
  INSERT INTO studio_slots (room_id, start_time) VALUES (v_room_2b, '12:00') RETURNING id INTO v_slot_2b_12;
  INSERT INTO studio_slots (room_id, start_time) VALUES (v_room_2b, '13:00') RETURNING id INTO v_slot_2b_13;

  -- ============================================================
  -- BOOKINGS
  --
  -- What each booking tests:
  --   Room 1A · 09:00 on 2026-04-10  → already booked
  --     └─ booking it again must return "This slot has already been booked."
  --   Room 1A · 10:00 on 2026-04-10  → second booked slot on same date
  --   Room 1A · 09:00 on 2026-04-15  → same slot, different date (must succeed)
  --   Room 1B · 10:00 on 2026-04-20  → cancellable upcoming booking (dancer dashboard)
  --   Room 2A · 11:00 on 2026-04-10  → gives Osh room a future booking
  --
  --   Rooms 1A, 1B, 2A all have future bookings → deleting them must be blocked.
  --   Room 2B has NO bookings → deleting it must succeed (for owner dashboard test).
  -- ============================================================

  INSERT INTO studio_bookings (slot_id, dancer_id, date)
  VALUES (v_slot_1a_09, v_dancer_id, '2026-04-10');

  INSERT INTO studio_bookings (slot_id, dancer_id, date)
  VALUES (v_slot_1a_10, v_dancer_id, '2026-04-10');

  INSERT INTO studio_bookings (slot_id, dancer_id, date)
  VALUES (v_slot_1a_09, v_dancer_id, '2026-04-15');

  INSERT INTO studio_bookings (slot_id, dancer_id, date)
  VALUES (v_slot_1b_10, v_dancer_id, '2026-04-20');

  INSERT INTO studio_bookings (slot_id, dancer_id, date)
  VALUES (v_slot_2a_11, v_dancer_id, '2026-04-10');

  -- ============================================================
  -- COMPETITIONS
  -- ============================================================

  -- Past — hidden from all listings (date < today)
  INSERT INTO competitions
    (organizer_id, name, date, start_time, end_time, city, address, description)
  VALUES (
    v_organizer_id,
    'Winter Open 2026',
    '2026-01-20', '10:00', '18:00',
    'Bishkek', 'Sports Palace, Bishkek',
    'Annual winter open competition across all dance styles.'
  )
  RETURNING id INTO v_comp_past;

  -- Today — upcoming because start_time (22:00) is late in the day
  INSERT INTO competitions
    (organizer_id, name, date, start_time, end_time, city, address, description)
  VALUES (
    v_organizer_id,
    'Spring Kickoff 2026',
    '2026-03-10', '22:00', '23:59',
    'Osh', 'City Arena, Osh',
    'Opening event of the spring dance season.'
  )
  RETURNING id INTO v_comp_today;

  -- Future 1 — Bishkek · 10:00–12:00
  -- Dancer is registered. Used as the base for conflict detection:
  --   registering for Future 2 (11:00–13:00 on same date) must be blocked.
  INSERT INTO competitions
    (organizer_id, name, date, start_time, end_time, city, address, description)
  VALUES (
    v_organizer_id,
    'Bishkek Rhythm Cup',
    '2026-04-15', '10:00', '12:00',
    'Bishkek', 'Dance Arena, Manas Ave 5, Bishkek',
    'Open hip-hop and street dance competition.'
  )
  RETURNING id INTO v_comp_future_1;

  -- Future 2 — Bishkek · 11:00–13:00 (overlaps Future 1)
  -- Attempting to register while already in Future 1 must be blocked.
  -- Touching times ARE allowed, so 12:00 start would pass — 11:00 must not.
  INSERT INTO competitions
    (organizer_id, name, date, start_time, end_time, city, address, description)
  VALUES (
    v_organizer_id,
    'Bishkek Freestyle Battle',
    '2026-04-15', '11:00', '13:00',
    'Bishkek', 'Cultural Center, Bishkek',
    'Freestyle battle open to all dance styles.'
  )
  RETURNING id INTO v_comp_future_2;

  -- Future 3 — Osh · different date · no conflict with anything
  -- Dancer can successfully register for this one.
  INSERT INTO competitions
    (organizer_id, name, date, start_time, end_time, city, address, description)
  VALUES (
    v_organizer_id,
    'Osh Grand Prix',
    '2026-05-20', '09:00', '17:00',
    'Osh', 'Grand Hall, Kurmanjan Datka St 1, Osh',
    'Premier annual dance grand prix.'
  )
  RETURNING id INTO v_comp_future_3;

  -- ============================================================
  -- COMPETITION REGISTRATIONS
  -- Dancer is pre-registered for Future 1 (Bishkek Rhythm Cup).
  -- ============================================================
  INSERT INTO competition_registrations
    (competition_id, dancer_id, full_name, dance_style, email)
  VALUES (
    v_comp_future_1,
    v_dancer_id,
    'Alex Dancer',
    'Hip-hop',
    'dancer@test.com'
  );

END;
$$;
