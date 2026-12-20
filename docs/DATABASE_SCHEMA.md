# YBMS Database Schema (Live)

This document describes the **real** Supabase project used by the app, inspected on 20 December 2026 through the Supabase MCP (`list_tables`, `execute_sql`, `list_migrations`, security advisors).

| Item | Live value |
|---|---|
| Project name | YBMS DBMS |
| Project ref | `rardwjyrsddaqbzciwou` |
| Region | `ap-northeast-2` |
| Postgres | 17 |
| API URL env | `VITE_SUPABASE_URL` → `https://rardwjyrsddaqbzciwou.supabase.co` |

The V2 client still talks mainly to `profiles`, `tickets`, `ticket_updates`, and Storage. The live database also contains `public.sites`, plus unused ticket columns `site_id` and `assigned_to`.

---

## 1. Public tables

| Table | RLS | Rows (20 Dec 2026) | Used by V2 client |
|---|---|---|---|
| `public.sites` | enabled | 2 | No |
| `public.tickets` | enabled | 2 | Yes |
| `public.ticket_updates` | enabled | 1 | Yes |
| `public.profiles` | enabled | 3 | Yes |

```
auth.users 1 ──── 1 profiles
                 profiles.id → auth.users.id  ON DELETE CASCADE

sites 1 ──── * tickets
              tickets.site_id → sites.id  ON DELETE NO ACTION
              tickets.site_name is a separate free-text column used by the V2 UI

tickets 1 ──── * ticket_updates
                 ticket_updates.ticket_id → tickets.id  ON DELETE CASCADE

tickets.photo_url → public URL of an object in storage bucket incident-photos
```

Indexes: each public table has only its primary-key unique btree index.

There are no public table triggers.

---

## 2. Table: `public.sites`

Building / property records. Present in the live database. **Not queried by any V2 component.** The create-ticket form still writes free-text `tickets.site_name`.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` | Primary key |
| `name` | `text` | NO | — | Site name |
| `location` | `text` | YES | — | Optional location |

Primary key: `sites_pkey (id)`  
Referenced by: `tickets.site_id`

### RLS

RLS is **enabled**. Before migration `enable_sites_rls_authenticated_staff`, the table had **no policies**, so authenticated staff could not read or write rows.

Current policies (authenticated staff read/write; no DELETE policy):

| Policy | Command | Role | Using | With check |
|---|---|---|---|---|
| Allow logged-in staff to read sites | `SELECT` | `authenticated` | `true` | — |
| Allow logged-in staff to insert sites | `INSERT` | `authenticated` | — | `true` |
| Allow logged-in staff to update sites | `UPDATE` | `authenticated` | `true` | `true` |

`anon` has no policy, so anonymous clients cannot access `sites` through RLS.

---

## 3. Table: `public.tickets`

Core incident record.

| Column | Type | Null | Default | Used by V2 client |
|---|---|---|---|---|
| `id` | `integer` | NO | `nextval('tickets_id_seq')` | Yes — shown as `#id`, search, CSV |
| `site_id` | `uuid` | YES | — | **No** — FK to `sites.id` |
| `unit_zone` | `text` | NO | — | Yes |
| `title` | `text` | NO | — | Yes |
| `description` | `text` | YES | — | Yes |
| `severity` | `text` | YES | `'Normal'` | Yes — UI values `Critical`, `High`, `Normal` |
| `status` | `text` | YES | `'Open'` | Yes — UI values `Open`, `In Progress`, `Resolved` |
| `resolution_summary` | `text` | YES | — | Yes |
| `created_by` | `text` | YES | — | Yes — display string, not a UUID |
| `created_at` | `timestamptz` | YES | `now()` | Yes |
| `site_name` | `text` | YES | — | Yes — free-text site label in the V2 UI |
| `photo_url` | `text` | YES | — | Yes |
| `assigned_to` | `text` | YES | — | **No** |

Primary key: `tickets_pkey (id)`  
Foreign keys:

- `tickets_site_id_fkey`: `site_id` → `sites.id` (`ON UPDATE NO ACTION`, `ON DELETE NO ACTION`)

No CHECK constraints enforce severity or status enums. The V2 UI supplies the allowed values.

### Client queries

- `App.jsx`: `select('*').order('created_at', { ascending: false })`
- `NewTicketModal.jsx`: insert `site_name`, `unit_zone`, `title`, `severity`, `description`, `photo_url`, `status: 'Open'`, `created_by`
- `TicketDetail.jsx`: update `status: 'Resolved'` and `resolution_summary`

The V2 insert does **not** write `site_id` or `assigned_to`.

### RLS

| Policy | Command | Role | Using | With check |
|---|---|---|---|---|
| Allow logged-in staff full access to tickets | `ALL` | `authenticated` | `true` | `true` |

This `ALL` policy includes `DELETE`. The V2 client never deletes tickets.

---

## 4. Table: `public.ticket_updates`

Chronological field notes on a ticket.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` | Primary key |
| `ticket_id` | `integer` | YES | — | FK to `tickets.id` |
| `author_email` | `text` | YES | — | Column name is historical. V2 stores `"Full Name (Role)"` |
| `update_text` | `text` | NO | — | Note body |
| `created_at` | `timestamptz` | YES | `now()` | Timeline order |

Primary key: `ticket_updates_pkey (id)`  
Foreign key: `ticket_updates_ticket_id_fkey`: `ticket_id` → `tickets.id` (`ON DELETE CASCADE`)

`ON DELETE CASCADE` means a hard-deleted ticket would also remove its timeline rows. The V2 client never deletes tickets.

### Client queries

- `TicketDetail.jsx`: `select('id, ticket_id, author_email, update_text, created_at').eq('ticket_id', ticket.id).order('created_at', { ascending: true })`
- `TicketDetail.jsx`: insert `ticket_id`, `author_email`, `update_text`

### RLS

| Policy | Command | Role | Using | With check |
|---|---|---|---|---|
| Allow logged-in staff full access to updates | `ALL` | `authenticated` | `true` | `true` |

This `ALL` policy includes `DELETE`. The V2 client only selects and inserts.

---

## 5. Table: `public.profiles`

Staff profile for the signed-in Auth user. Feed access requires `full_name` and `role`.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | NO | — | Primary key; equals `auth.users.id` |
| `email` | `text` | YES | — | Copied from Auth |
| `full_name` | `text` | NO | — | Required |
| `role` | `text` | YES | `'Staff'` | UI roles: `Building Manager`, `Caretaker`, `Technician`, `Admin` |

Primary key: `profiles_pkey (id)`  
Foreign key: `profiles_id_fkey`: `id` → `auth.users.id` (`ON DELETE CASCADE`)

Live rows currently include roles `Admin` and `Building Manager`. The database default `'Staff'` is not one of the Profile Setup dropdown values.

### Client queries

- `App.jsx`: `select('id, email, full_name, role').eq('id', userId).maybeSingle()`
- `ProfileSetup.jsx`: `upsert({ id, email, full_name, role }, { onConflict: 'id' }).select().single()`

### RLS

| Policy | Command | Role | Using | With check |
|---|---|---|---|---|
| Authenticated users can read profiles | `SELECT` | `authenticated` | `true` | — |
| Users can update own profile | `ALL` | `authenticated` | `auth.uid() = id` | `auth.uid() = id` |

The second policy is named “update” but is `ALL` for the owner’s own row, which is what allows Profile Setup upsert.

---

## 6. Auth

Login uses `supabase.auth.signInWithPassword`. Session restore uses `getSession` and `onAuthStateChange`. Logout uses `signOut`.

There is no public sign-up screen.

---

## 7. Storage bucket: `incident-photos`

| Property | Live value |
|---|---|
| Bucket id / name | `incident-photos` |
| Public | `true` |
| File size limit | `512000` bytes (500 KB) |
| Allowed MIME types | `image/jpeg`, `image/png`, `image/webp`, `image/gif` |
| Created | 2026-11-26 |

### Client usage (`NewTicketModal.jsx`)

1. Upload to `tickets/{timestamp}-{uuid}.{ext}` with `upsert: false`
2. `getPublicUrl(filePath)`
3. Save the public URL on `tickets.photo_url`

The V2 file input uses `accept="image/*"`. The bucket itself only allows jpeg, png, webp, and gif, and rejects files over 500 KB.

### Storage policies (`storage.objects`)

| Policy | Command | Role | Rule |
|---|---|---|---|
| Allow authenticated photo uploads | `INSERT` | `authenticated` | `bucket_id = 'incident-photos'` |
| Allow public photo viewing | `SELECT` | `public` | `bucket_id = 'incident-photos'` |

No UPDATE or DELETE storage policies exist for this bucket.

---

## 8. Grants

`anon`, `authenticated`, and `service_role` currently have table-level `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `REFERENCES`, and `TRIGGER` on all four public tables. RLS is the actual access gate for `anon` and `authenticated`. `service_role` bypasses RLS.

---

## 9. Database functions

`public.rls_auto_enable()` is a `SECURITY DEFINER` event-trigger function that enables RLS on newly created `public` tables. Security advisors currently warn that `anon` and `authenticated` can execute it via `/rest/v1/rpc/rls_auto_enable`. That function is unrelated to the V2 UI.

---

## 10. Applied migration

Recorded migration:

| Version | Name |
|---|---|
| `20261220175247` | `enable_sites_rls_authenticated_staff` |

SQL applied:

```sql
-- sites already has RLS enabled, but no policies exist, so authenticated staff cannot read or write rows.
alter table public.sites enable row level security;

drop policy if exists "Allow logged-in staff to read sites" on public.sites;
drop policy if exists "Allow logged-in staff to insert sites" on public.sites;
drop policy if exists "Allow logged-in staff to update sites" on public.sites;

create policy "Allow logged-in staff to read sites"
  on public.sites
  for select
  to authenticated
  using (true);

create policy "Allow logged-in staff to insert sites"
  on public.sites
  for insert
  to authenticated
  with check (true);

create policy "Allow logged-in staff to update sites"
  on public.sites
  for update
  to authenticated
  using (true)
  with check (true);
```

The same SQL can be re-run in the Supabase SQL Editor if needed. After this migration, the security advisor **RLS Enabled No Policy** finding for `public.sites` is cleared.

---

## 11. Client vs live database gaps

| Live object | V2 client behavior |
|---|---|
| `public.sites` | Unused. UI stores site as `tickets.site_name` text |
| `tickets.site_id` | Unused |
| `tickets.assigned_to` | Unused |
| `tickets` / `ticket_updates` `ALL` policies | Client never deletes; policies still allow DELETE for authenticated staff |
| `incident-photos` 500 KB / MIME limits | UI accepts `image/*` and does not pre-check size |

---

## 12. V3 schema direction (not live yet)

These objects do **not** exist yet:

1. Asset / equipment registry (QR-linked), related to `sites` and tickets
2. Vendor records and dispatch magic-link tokens
3. Immutable audit log tables and PDF dossier artifacts
4. Repair cost and warranty ledger rows
5. Organizations / memberships for admin-provisioned multi-tenant isolation

V3 work must keep audit integrity: no hard-delete of tickets, assets, or logs. Prefer statuses such as `Archived`, `Invalid`, and `Resolved`.
