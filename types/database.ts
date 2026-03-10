// TypeScript types for DanceFlow database tables

export type Role = "dancer" | "organizer" | "studio_owner";

export interface Profile {
  id: string;
  user_id: string;
  name: string;
  email: string;
  role: Role;
  dance_style: string | null;
}

export interface Competition {
  id: string;
  organizer_id: string;
  name: string;
  date: string;
  start_time: string;
  end_time: string;
  city: string;
  address: string;
  description: string;
  dance_style: string | null;
  created_at: string;
}

export interface CompetitionRegistration {
  id: string;
  competition_id: string;
  dancer_id: string;
  full_name: string;
  dance_style: string;
  email: string;
  created_at: string;
}

export interface StudioRoom {
  id: string;
  owner_id: string;
  name: string;
  description: string;
  price_per_hour: number;
  photo_url: string;
  city: string;
  address: string;
  created_at: string;
}

export interface StudioSlot {
  id: string;
  room_id: string;
  start_time: string;
}

export interface StudioBooking {
  id: string;
  slot_id: string;
  dancer_id: string;
  date: string;
  created_at: string;
}
