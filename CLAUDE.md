
# CLAUDE.md

## 1. Project Overview
DanceFlow is a bilingual (Russian/English) web platform where 
dancers can discover dance competitions and book rehearsal studio 
rooms in one place. The system supports three roles: dancers, 
organizers, and studio owners. Public browsing is open to everyone; 
registrations and bookings require authentication.

---

## 2. Tech Stack
- Next.js 14 (App Router)
- Tailwind CSS
- Supabase (PostgreSQL)
- Supabase Auth
- Supabase Storage
- Vercel

---

## 3. Never Do
- Introduce libraries not in the approved tech stack
- Change the defined database schema
- Create additional database tables without explicit instruction
- Store or convert timezones (all times are Bishkek UTC+6)
- Add API routes not defined in the specification
- Add payment systems or payment logic
- Add additional user roles
- Allow users to change roles after signup
- Implement email verification
- Store multiple photos for studio rooms
- Create slot durations other than exactly 1 hour
- Allow double booking of a slot on the same date
- Change folder structure conventions
- Write server logic inside UI components

---

## 4. Error Handling Rules

All API routes must return structured JSON.

**Success:**
```json
{ "success": true }
```

**Error:**
```json
{ "success": false, "error": "Error message" }
```

**Required behaviors:**
- Slot already booked → `"This slot has already been booked."`
- Unauthorized access → HTTP 403
- Missing session → HTTP 401
- Missing required fields → HTTP 400
- Never expose raw database errors to the client

---

## 5. Naming Conventions

| Type | Convention | Example |
|------|-----------|---------|
| Database tables | snake_case | `studio_rooms` |
| Database columns | snake_case | `price_per_hour` |
| React components | PascalCase | `CompetitionCard` |
| Utility files | camelCase | `supabaseClient.ts` |
| Component files | PascalCase | `SlotSelector.tsx` |
| API route files | always named | `route.ts` |

---

## 6. Before Starting a New Feature
- [ ] Feature exists in the requirements document
- [ ] Feature does not require a new database table
- [ ] API route already exists in the defined structure
- [ ] UI component belongs in the correct folder
- [ ] Feature respects defined user roles
- [ ] Feature does not violate slot booking rules
- [ ] Feature does not modify authentication behavior
- [ ] Feature follows defined folder structure

If any rule would be violated → stop and request clarification.

---

## 7. After Completing a Feature
- [ ] Feature works with Supabase queries only
- [ ] Authentication checks present where required
- [ ] API routes return correct JSON structure
- [ ] No business logic inside UI components
- [ ] Database writes occur only through API routes
- [ ] Naming conventions respected
- [ ] Slot booking rules still enforced
- [ ] No duplicate logic introduced

---

## 8. Database Rules
- Use Supabase client queries only
- Never write raw SQL unless absolutely necessary
- `UNIQUE(slot_id, date)` constraint must exist on `studio_bookings`
- Competition deletion must cascade to `competition_registrations`
- Slot duration is always 1 hour — end time is never stored
- Slot end time is always calculated as `start_time + 1 hour`
- Slots repeat daily
- Available slots = `studio_slots` MINUS `studio_bookings` 
  where `date = selected_date`
- City filters use case-insensitive exact match

---

## 9. Auth Rules
- All protected routes validate session via `supabase.auth.getUser()`
- Missing session → return HTTP 401
- User role must be verified before role-specific actions
- Roles are immutable after signup

**Protected routes:**
- competition creation, editing, deletion
- competition registration, unregister
- studio room creation, editing, deletion
- slot booking, cancellation

---

## 10. File Structure Rules
```
app/                          → all pages
app/api/                      → all API routes
components/                   → all React components
lib/supabaseClient.ts         → Supabase client setup
lib/queries.ts                → reusable database queries
types/                        → TypeScript type definitions
```

- No business logic in `components/`
- All business logic in API routes or `lib/queries.ts`
