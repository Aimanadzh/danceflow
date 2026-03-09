# task.md — DanceFlow

---

## 1. Project Overview

DanceFlow is a platform for dancers and studio owners that solves two main problems:

1. **Studio booking** — dancers can find and book rehearsal studio rooms
2. **Dance competition discovery and registration** — dancers can find and register for competitions

The system supports three roles: **Dancer**, **Studio Owner**, and **Competition Organizer**. Users must create an account and choose their role during registration. A user's role **cannot be changed later**.

The system uses **Supabase** for database, authentication, and storage. All times are stored in **local Bishkek time (UTC+6)**. No timezone conversions are required.

---

## 2. Tech Stack (with Justification)

| Layer | Technology | Reason |
|-------|-----------|--------|
| Frontend | Next.js 14 (App Router) | Server + client rendering, built-in API routes, easy Supabase integration |
| Styling | Tailwind CSS | Utility-first, fast to build with, works natively with Next.js |
| Database | Supabase (PostgreSQL) | Managed PostgreSQL, built-in auth, row-level security |
| Authentication | Supabase Auth | Secure session management, easy user retrieval via `supabase.auth.getUser()` |
| File Storage | Supabase Storage | Stores studio room photos, integrated with the same Supabase project |
| Deployment | Vercel | Free tier, native Next.js support, zero config |

---

## 3. Folder Structure

```
danceflow/
│
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── login/
│   │   └── page.tsx
│   ├── register/
│   │   └── page.tsx
│   ├── competitions/
│   │   ├── page.tsx
│   │   └── [id]/
│   │       └── page.tsx
│   ├── studios/
│   │   ├── page.tsx
│   │   └── [id]/
│   │       └── page.tsx
│   ├── dashboard/
│   │   ├── page.tsx
│   │   ├── dancer/
│   │   │   └── page.tsx
│   │   ├── organizer/
│   │   │   └── page.tsx
│   │   └── owner/
│   │       └── page.tsx
│   └── api/
│       ├── auth/
│       │   ├── signup/route.ts
│       │   ├── login/route.ts
│       │   └── logout/route.ts
│       ├── competitions/
│       │   ├── create/route.ts
│       │   ├── edit/route.ts
│       │   └── delete/route.ts
│       ├── registrations/
│       │   ├── register/route.ts
│       │   └── unregister/route.ts
│       ├── bookings/
│       │   ├── book/route.ts
│       │   └── cancel/route.ts
│       ├── studios/
│       │   ├── create/route.ts
│       │   ├── edit/route.ts
│       │   └── delete/route.ts
│       └── slots/
│           ├── create/route.ts
│           └── delete/route.ts
│
├── components/
│   ├── CompetitionCard.tsx
│   ├── StudioCard.tsx
│   ├── SlotSelector.tsx
│   ├── CityFilter.tsx
│   ├── RegistrationForm.tsx
│   └── BookingForm.tsx
│
├── lib/
│   ├── supabaseClient.ts
│   ├── auth.ts
│   └── queries.ts
│
├── types/
│   └── database.ts
│
├── styles/
│   └── globals.css
│
├── public/
├── CLAUDE.md
├── task.md
├── tailwind.config.ts
├── next.config.js
└── package.json
```

---

## 4. Features with Acceptance Criteria

> Features are listed in **dependency order**. Build in this order. Do not skip or reorder.

---

### FEATURE 1 — AUTHENTICATION

Users create accounts and log in. Role is selected at signup and is immutable.

**Available roles:** `dancer` | `studio_owner` | `organizer`

**Acceptance Criteria**
- [ ] Can a user create an account with email and password?
- [ ] Does the user select a role during signup?
- [ ] Is the role stored in the database?
- [ ] Is the role immutable after registration?
- [ ] Can a user log in with valid credentials?
- [ ] Can a user log out?
- [ ] Do protected API routes validate sessions using `supabase.auth.getUser()`?
- [ ] Is a request rejected if the session is missing?

---

### FEATURE 2 — STUDIO MANAGEMENT

Studio owners can create studios. Studios belong to owners and contain rooms.

**Acceptance Criteria**
- [ ] Can a studio owner create a studio?
- [ ] Does the studio belong to the logged-in owner?
- [ ] Can an owner manage multiple studios?
- [ ] Can a studio contain multiple rooms?
- [ ] Is a photo required when creating a room?
- [ ] Is exactly one photo stored per room?
- [ ] Is the photo stored using `photo_url`?
- [ ] Is the photo deleted from Supabase Storage when the room is deleted?

---

### FEATURE 3 — SLOT CREATION

Studio owners define 1-hour slots. Only `start_time` is stored. `end_time` is always `start_time + 1 hour` (implicit, never stored).

**Slot format:** `TIME` stored as `HH:MM` (e.g. `09:00`)

**Acceptance Criteria**
- [ ] Can an owner create slots for a room?
- [ ] Is slot time stored as `TIME` in `HH:MM` format?
- [ ] Is slot duration always exactly 1 hour?
- [ ] Is end time never stored in the database?

---

### FEATURE 4 — SLOT REMOVAL

Owners can remove slots even if bookings exist. Existing bookings stay valid until their date passes.

**Acceptance Criteria**
- [ ] Can an owner remove a slot?
- [ ] Can a slot be removed even if bookings exist?
- [ ] Do existing bookings remain active after slot removal?
- [ ] Are bookings unaffected until their date passes?

---

### FEATURE 5 — STUDIO BOOKING

Dancers book studio slots. Each slot creates one row in `studio_bookings`. Partial booking is allowed — if one slot in a multi-slot request fails, the others still succeed.

**Double booking prevention:** `UNIQUE(slot_id, date)` constraint on `studio_bookings`.

**Race condition response:** `"This slot has already been booked."`

**Acceptance Criteria**
- [ ] Can a dancer view available slots?
- [ ] Can a dancer book a slot?
- [ ] Is one row stored per booked slot?
- [ ] Can a dancer book multiple consecutive slots at once?
- [ ] If one slot fails, do the others still succeed?
- [ ] Is booking blocked if `(slot_id, date)` already exists?
- [ ] Does the API return `"This slot has already been booked."` on conflict?

---

### FEATURE 6 — BOOKING CANCELLATION

Dancers can cancel bookings. Cancelled slots return to available.

**Acceptance Criteria**
- [ ] Can a dancer cancel a booking?
- [ ] Is the booking row deleted from `studio_bookings`?
- [ ] Does the slot become available again after cancellation?

---

### FEATURE 7 — ROOM DELETION BLOCK

A room cannot be deleted if bookings exist for its slots.

**Error message:** `"This room cannot be deleted because bookings exist."`

**Acceptance Criteria**
- [ ] Is room deletion blocked if bookings exist?
- [ ] Is the correct error message shown to the owner?

---

### FEATURE 8 — COMPETITIONS

Organizers create, edit, and delete competitions. Only upcoming competitions are shown.

**Upcoming rule:**
```
date > today
OR
date = today AND start_time > current time
```

**Sorting:** `date ASC` (earliest first)

**Acceptance Criteria**
- [ ] Can an organizer create a competition?
- [ ] Are past competitions hidden from all listings?
- [ ] Are competitions sorted by earliest date first?
- [ ] Can an organizer edit competition details freely?
- [ ] Are existing registrations preserved when a competition is edited?
- [ ] Can an organizer delete a competition?
- [ ] Are all registrations cascade deleted when a competition is deleted?

---

### FEATURE 9 — COMPETITION CONFLICT CHECK

System blocks registration if the dancer is already registered for an overlapping competition on the same date.

**Conflict rule:**
```
A.start_time < B.end_time AND A.end_time > B.start_time
```

**Touching times are NOT a conflict:**
- Competition A: `10:00–12:00` + Competition B: `12:00–14:00` → ✅ Allowed

**Conflict example:**
- Competition A: `10:00–12:00` + Competition B: `11:30–13:00` → ❌ Blocked

**Error message:** `"You are already registered for another competition at this time."`

**Acceptance Criteria**
- [ ] Is registration blocked if a time conflict exists?
- [ ] Is the correct conflict message shown to the dancer?
- [ ] Are touching competition times allowed?

---

### FEATURE 10 — COMPETITION REGISTRATION & UNREGISTER

Dancers can register for and unregister from competitions.

**Acceptance Criteria**
- [ ] Can a dancer register for a competition?
- [ ] Is the registration row stored in `competition_registrations`?
- [ ] Can a dancer unregister from a competition?
- [ ] Is the registration row deleted on unregister?

---

### FEATURE 11 — CITY FILTER

Competitions and studios are filterable by city. Match is **case-insensitive exact match**.

Example: `bishkek = Bishkek = BISHKEK`

**Acceptance Criteria**
- [ ] Can competitions be filtered by city?
- [ ] Can studios be filtered by city?
- [ ] Is the match case-insensitive?
- [ ] Is the match exact (not partial)?

---

### FEATURE 12 — DANCER DASHBOARD

Centralized view for the dancer after login.

**Shows:**
- Upcoming studio bookings (date not yet passed) → with **Cancel** button
- Competition registrations → with **Unregister** button
- Full list of upcoming competitions → with **city filter**

**Acceptance Criteria**
- [ ] Does the dashboard show upcoming studio bookings?
- [ ] Does each booking show: studio name, room name, date, start time?
- [ ] Does each booking include a cancel option?
- [ ] Does the dashboard show competition registrations?
- [ ] Does each registration show: title, city, date, start time, end time?
- [ ] Does each registration include an unregister option?
- [ ] Does the dashboard show all upcoming competitions?
- [ ] Can the competition list be filtered by city?
- [ ] Is the city filter case-insensitive?

---

### FEATURE 13 — ORGANIZER DASHBOARD

Organizer's management view after login.

**Shows:**
- List of their posted competitions → with **Edit** and **Delete** options
- List of dancers registered for each competition

**Acceptance Criteria**
- [ ] Does the dashboard list all competitions created by the organizer?
- [ ] Does each competition show: title, city, date, start time, end time?
- [ ] Does each competition include edit and delete options?
- [ ] Can the organizer view dancers registered for each competition?
- [ ] Does each registered dancer entry show: email and registration timestamp?
- [ ] Does deleting a competition cascade delete all its registrations?

---

### FEATURE 14 — STUDIO OWNER DASHBOARD

Owner's management view after login.

**Shows:**
- List of all their rooms → with **Edit** and **Delete** options
- Slot management per room (view, create, delete slots)

**Acceptance Criteria**
- [ ] Does the dashboard list all rooms belonging to the owner?
- [ ] Does each room show: studio name, room name, room photo?
- [ ] Does each room include edit and delete options?
- [ ] Is room deletion blocked if bookings exist?
- [ ] Can the owner view existing slots per room?
- [ ] Can the owner create new slots?
- [ ] Can the owner delete slots?
- [ ] Do existing bookings remain valid after slot deletion?

---

## 5. Database Schema

### `profiles`
```
id          uuid  PK
user_id     uuid  → auth.users
name        text
email       text
role        text  (dancer | organizer | studio_owner)
dance_style text  (nullable — only for dancers)
```

---

### `competitions`
```
id            uuid  PK
organizer_id  uuid  → profiles.id
name          text
date          date
start_time    time
end_time      time
city          text
address       text
description   text
created_at    timestamptz
```
**Relationship:** organizer → competitions (1:N)

---

### `competition_registrations`
```
id              uuid  PK
competition_id  uuid  → competitions.id  (CASCADE DELETE)
dancer_id       uuid  → profiles.id
full_name       text
dance_style     text
email           text
created_at      timestamptz
```
**Relationships:** competition → registrations (1:N), dancer → registrations (1:N)

---

### `studio_rooms`
```
id             uuid  PK
owner_id       uuid  → profiles.id
name           text
description    text
price_per_hour numeric
photo_url      text  (required)
city           text
address        text
created_at     timestamptz
```
**Relationship:** studio_owner → rooms (1:N)

---

### `studio_slots`
```
id          uuid  PK
room_id     uuid  → studio_rooms.id
start_time  time  (HH:MM format)
```
> End time is never stored. Always calculated as `start_time + 1 hour`.

**Relationship:** room → slots (1:N)

---

### `studio_bookings`
```
id         uuid  PK
slot_id    uuid  → studio_slots.id
dancer_id  uuid  → profiles.id
date       date
created_at timestamptz
```
**Constraint:** `UNIQUE(slot_id, date)` — prevents double booking

**Relationships:** slot → booking (1:1 per date), dancer → bookings (1:N)

---

## 6. API Endpoints

### AUTH
| Method | Route | Checks | Action |
|--------|-------|--------|--------|
| POST | `/api/auth/signup` | Required fields present | Create user + insert profile |
| POST | `/api/auth/login` | Valid credentials | Return session |
| POST | `/api/auth/logout` | Active session | Destroy session |

---

### COMPETITIONS
| Method | Route | Checks | Action |
|--------|-------|--------|--------|
| GET | `/api/competitions` | — | Return upcoming competitions, sorted by date ASC, filterable by city |
| POST | `/api/competitions/create` | Auth + role = organizer | Insert into competitions |
| POST | `/api/competitions/edit` | Auth + owns competition | Update competitions |
| POST | `/api/competitions/delete` | Auth + owns competition | Delete + cascade registrations |

---

### REGISTRATIONS
| Method | Route | Checks | Action |
|--------|-------|--------|--------|
| POST | `/api/registrations/register` | Auth + no time conflict | Insert into competition_registrations |
| POST | `/api/registrations/unregister` | Auth + owns registration | Delete from competition_registrations |

---

### BOOKINGS
| Method | Route | Checks | Action |
|--------|-------|--------|--------|
| POST | `/api/bookings/book` | Auth + slot availability | Insert into studio_bookings |
| POST | `/api/bookings/cancel` | Auth + owns booking | Delete from studio_bookings |

---

### STUDIOS
| Method | Route | Checks | Action |
|--------|-------|--------|--------|
| GET | `/api/studios` | — | Return studios, sorted by created_at DESC, filterable by city |
| POST | `/api/studios/create` | Auth + role = studio_owner | Insert into studio_rooms |
| POST | `/api/studios/edit` | Auth + owns room | Update studio_rooms |
| POST | `/api/studios/delete` | Auth + owns room + no bookings | Delete room + photo from storage |

---

### SLOTS
| Method | Route | Checks | Action |
|--------|-------|--------|--------|
| GET | `/api/slots?room_id=` | — | Return slots for room |
| POST | `/api/slots/create` | Auth + role = studio_owner | Insert into studio_slots |
| POST | `/api/slots/delete` | Auth + owns room | Delete from studio_slots |

---

## 7. Seed Data Requirements

> Every feature must be testable using seed data only. No manual data creation required.

### Demo Accounts
| Email | Password | Role |
|-------|----------|------|
| `dancer@test.com` | `test1234` | dancer |
| `owner@test.com` | `test1234` | studio_owner |
| `organizer@test.com` | `test1234` | organizer |

---

### Studios
- 2 studios owned by `owner@test.com`
- Each studio in a different city (e.g. Bishkek, Almaty)

### Rooms
- 2 rooms per studio (4 rooms total)
- Each room has a `photo_url`

### Slots
Each room has these slots: `09:00`, `10:00`, `11:00`, `12:00`, `13:00`

### Bookings
- Some slots already booked (to test conflict detection and room deletion block)

### Competitions
| Type | Date | City |
|------|------|------|
| Past | Any past date | Bishkek |
| Today | Today's date | Almaty |
| Future | Any future date | Bishkek |
| Future | Any future date | Almaty |

### Registrations
- `dancer@test.com` registered for at least one future competition

---

## 8. User Flows

### Dancer Books Studio
1. User logs in
2. User opens `/studios`
3. User filters by city (optional)
4. User selects a studio room
5. User selects a date
6. User views available slots (all slots minus booked slots for that date)
7. User selects one or more slots
8. API checks `UNIQUE(slot_id, date)` for each slot
9. Successful slots inserted into `studio_bookings`
10. Failed slots return `"This slot has already been booked."`

---

### Dancer Cancels Booking
1. Dancer logs in → opens dancer dashboard
2. Navigates to upcoming bookings
3. Clicks **Cancel** on a booking
4. API deletes row from `studio_bookings`
5. Slot becomes available again for that date

---

### Dancer Registers for Competition
1. Dancer opens `/competitions` or dancer dashboard
2. Views upcoming competitions
3. Clicks **Register**
4. System checks for time conflicts with existing registrations
5. If conflict → return `"You are already registered for another competition at this time."`
6. If no conflict → insert row into `competition_registrations`
7. Confirmation shown on screen

---

### Dancer Unregisters from Competition
1. Dancer logs in → opens dancer dashboard
2. Views competition registrations
3. Clicks **Unregister**
4. API deletes row from `competition_registrations`

---

### Studio Owner Creates Room
1. Owner logs in → opens owner dashboard
2. Clicks create room
3. Fills form: name, description, price, city, address, time slots, photo
4. Photo uploaded to Supabase Storage → `photo_url` saved
5. Row inserted into `studio_rooms`
6. Slots inserted into `studio_slots`
7. Room appears in public listing immediately

---

### Studio Owner Manages Slots
1. Owner logs in → opens owner dashboard
2. Selects a room
3. Views existing slots
4. Creates or deletes slots
5. Changes reflected in `studio_slots` immediately

---

### Organizer Creates Competition
1. Organizer logs in → opens organizer dashboard
2. Clicks create competition
3. Fills form: name, date, start time, end time, city, address, description
4. Row inserted into `competitions`
5. Competition appears in upcoming list

---

### Organizer Views Registered Dancers
1. Organizer logs in → opens organizer dashboard
2. Selects a competition
3. System fetches rows from `competition_registrations` for that competition
4. Displays dancer email and registration timestamp