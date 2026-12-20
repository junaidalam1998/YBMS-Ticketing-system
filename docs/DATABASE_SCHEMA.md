# YBMS Database Schema (Live)

This document describes the **real** Supabase project used by the app, inspected on 21 December 2026 through the Supabase MCP after the permanent paper trail migration.

| Item | Live value |
|---|---|
| Project name | YBMS DBMS |
| Project ref | `rardwjyrsddaqbzciwou` |
| Region | `ap-northeast-2` |
| Postgres | 17 |
| API URL env | `VITE_SUPABASE_URL` → `https://rardwjyrsddaqbzciwou.supabase.co` |

---

## 1. Public tables

| Table | RLS | Used by client |
|---|---|---|
| `public.organizations` | enabled | Yes — tenant root and dossier header |
| `public.sites` | enabled | Yes |
| `public.assets` | enabled | Yes |
| `public.tickets` | enabled | Yes |
| `public.ticket_updates` | enabled | Yes |
| `public.profiles` | enabled | Yes |
| `public.audit_logs` | enabled | Yes — permanent paper trail and official PDF export events |
| `public.vendors` | enabled | Yes — staff vendor directory |
| `public.vendor_dispatches` | enabled | Yes — staff dispatch records; vendors use token RPCs |

```
auth.users 1 ──── 1 profiles
                 profiles.org_id → organizations.id

organizations 1 ──── * profiles
organizations 1 ──── * sites
organizations 1 ──── * tickets
organizations 1 ──── * assets
organizations 1 ──── * audit_logs
organizations 1 ──── * vendors
organizations 1 ──── * vendor_dispatches

sites 1 ──── * assets
sites 1 ──── * tickets
assets 1 ──── * tickets
tickets 1 ──── * ticket_updates
tickets 1 ──── * audit_logs
tickets 1 ──── * vendor_dispatches
vendors 1 ──── * vendor_dispatches

tickets.photo_url → incident-photos public URL
vendor_dispatches.proof_photo_url → incident-photos/vendor-dispatches/…
```

---

## 2. Table: `public.organizations`

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` |
| `name` | `text` | NO | — |
| `created_at` | `timestamptz` | YES | `now()` |

Seeded row: `YBMS Operations`.

### RLS

| Policy | Command | Role | Using |
|---|---|---|---|
| Staff can read their organization | `SELECT` | `authenticated` | `id = current_staff_org_id()` |

---

## 3. Table: `public.sites`

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` |
| `name` | `text` | NO | — |
| `location` | `text` | YES | — |
| `org_id` | `uuid` | NO | `current_staff_org_id()` | FK → `organizations.id` |

RLS is enabled. Existing sites were backfilled to `YBMS Operations`.

### RLS (org-scoped)

| Policy | Command | Role | Using | With check |
|---|---|---|---|---|
| Org staff can read sites | `SELECT` | `authenticated` | `org_id = current_staff_org_id()` | — |
| Org staff can insert sites | `INSERT` | `authenticated` | — | `org_id = current_staff_org_id()` |
| Org staff can update sites | `UPDATE` | `authenticated` | `org_id = current_staff_org_id()` | `org_id = current_staff_org_id()` |

---

## 4. Table: `public.assets`

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` |
| `org_id` | `uuid` | NO | — |
| `site_id` | `uuid` | NO | — |
| `name` | `text` | NO | — |
| `category` | `text` | YES | — |
| `serial_number` | `text` | YES | — |
| `warranty_expiry` | `date` | YES | — |
| `qr_slug` | `text` | NO | unique |
| `created_at` | `timestamptz` | YES | `now()` |

### RLS (org-scoped)

| Policy | Command | Role | Using | With check |
|---|---|---|---|---|
| Org staff can read assets | `SELECT` | `authenticated` | `org_id = current_staff_org_id()` | — |
| Org staff can insert assets | `INSERT` | `authenticated` | — | `org_id = current_staff_org_id()` |
| Org staff can update assets | `UPDATE` | `authenticated` | `org_id = current_staff_org_id()` | `org_id = current_staff_org_id()` |

---

## 5. Table: `public.tickets`

| Column | Type | Null | Default | Client usage |
|---|---|---|---|---|
| `id` | `integer` | NO | `nextval('tickets_id_seq')` | Yes |
| `site_id` | `uuid` | YES | — | Yes |
| `unit_zone` | `text` | NO | — | Yes |
| `title` | `text` | NO | — | Yes |
| `description` | `text` | YES | — | Yes |
| `severity` | `text` | YES | `'Normal'` | Yes |
| `status` | `text` | YES | `'Open'` | Yes |
| `resolution_summary` | `text` | YES | — | Yes |
| `created_by` | `text` | YES | — | Yes |
| `created_at` | `timestamptz` | YES | `now()` | Yes |
| `site_name` | `text` | YES | — | Yes |
| `photo_url` | `text` | YES | — | Yes |
| `assigned_to` | `text` | YES | — | Yes — set to the vendor company name on dispatch |
| `asset_id` | `uuid` | YES | — | Yes |
| `labor_cost` | `numeric(10,2)` | YES | `0` | Yes — captured on resolve |
| `parts_cost` | `numeric(10,2)` | YES | `0` | Yes — captured on resolve |
| `parts_replaced` | `text` | YES | — | Yes — captured on resolve |
| `is_warranty_claim` | `boolean` | YES | `false` | Yes — captured on resolve |
| `org_id` | `uuid` | NO | `current_staff_org_id()` | Yes — company that owns the ticket; FK → `organizations.id` |

Checks: `tickets_labor_cost_nonnegative`, `tickets_parts_cost_nonnegative`. Existing tickets were backfilled to `YBMS Operations`.

Trigger `tickets_log_compliance_changes` writes an `audit_logs` row when `status`, `severity`, `assigned_to`, or `resolution_summary` changes.

### RLS (org-scoped)

| Policy | Command | Role | Using | With check |
|---|---|---|---|---|
| Org staff can read tickets | `SELECT` | `authenticated` | `org_id = current_staff_org_id()` | — |
| Org staff can insert tickets | `INSERT` | `authenticated` | — | `org_id = current_staff_org_id()` |
| Org staff can update tickets | `UPDATE` | `authenticated` | `org_id = current_staff_org_id()` | `org_id = current_staff_org_id()` |

There is no DELETE policy. `authenticated` DELETE is revoked.

---

## 6. Table: `public.ticket_updates`

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` |
| `ticket_id` | `integer` | YES | — |
| `author_email` | `text` | YES | — |
| `update_text` | `text` | NO | — |
| `created_at` | `timestamptz` | YES | `now()` |

### RLS (follows parent ticket company)

| Policy | Command | Role | Using | With check |
|---|---|---|---|---|
| Org staff can read ticket updates | `SELECT` | `authenticated` | parent `tickets.org_id = current_staff_org_id()` | — |
| Org staff can insert ticket updates | `INSERT` | `authenticated` | — | parent `tickets.org_id = current_staff_org_id()` |
| Org staff can update ticket updates | `UPDATE` | `authenticated` | parent `tickets.org_id = current_staff_org_id()` | parent `tickets.org_id = current_staff_org_id()` |

Vendor sign-off writes a timeline row through `submit_vendor_signoff`. The public RPC is `SECURITY INVOKER` and calls a `private` `SECURITY DEFINER` implementation. Vendors never receive table grants.

---

## 7. Table: `public.profiles`

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | `uuid` | NO | — |
| `email` | `text` | YES | — |
| `full_name` | `text` | NO | — |
| `role` | `text` | YES | `'Staff'` |
| `org_id` | `uuid` | NO | — |

### RLS

| Policy | Command | Role | Using | With check |
|---|---|---|---|---|
| Staff can read own org profiles | `SELECT` | `authenticated` | `id = auth.uid() or org_id = current_staff_org_id()` | — |
| Users can update own profile | `ALL` | `authenticated` | `auth.uid() = id` | `auth.uid() = id` |

---

## 8. Table: `public.audit_logs`

Append-only permanent paper trail.

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` |
| `org_id` | `uuid` | YES | — | FK → `organizations.id` |
| `ticket_id` | `integer` | YES | — | FK → `tickets.id` |
| `actor_email` | `text` | YES | — |
| `action` | `text` | NO | — | e.g. `ticket_fields_changed`, `dossier_exported` |
| `details` | `jsonb` | YES | — | Payload summary kept from the earlier audit slice |
| `created_at` | `timestamptz` | YES | `now()` |

Indexes: `audit_logs_pkey`, `audit_logs_org_id_idx`, `audit_logs_ticket_id_idx`, `audit_logs_created_at_idx`.

### RLS

| Policy | Command | Role | Using | With check |
|---|---|---|---|---|
| Org staff can read audit logs | `SELECT` | `authenticated` | `org_id = current_staff_org_id()` | — |
| Org staff can insert audit logs | `INSERT` | `authenticated` | — | `org_id = current_staff_org_id()` |

There are **no UPDATE or DELETE policies**. `anon` has no table privileges. `authenticated` has `SELECT`, `INSERT`, `REFERENCES`, and `TRIGGER` only. `UPDATE`, `DELETE`, and `TRUNCATE` are revoked. Triggers `audit_logs_prevent_update` and `audit_logs_prevent_delete` raise `audit_logs is append-only`.

---

## 9. Table: `public.vendors`

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` |
| `org_id` | `uuid` | NO | — | FK → `organizations.id` |
| `company_name` | `text` | NO | — |
| `specialty` | `text` | YES | — |
| `contact_phone` | `text` | YES | — |
| `status` | `text` | NO | `'Active'` | `Active` or `Archived` |
| `created_at` | `timestamptz` | YES | `now()` |

`status` was added so vendors can be archived. There is no DELETE policy or grant.

### RLS (org-scoped)

| Policy | Command | Role | Using | With check |
|---|---|---|---|---|
| Org staff can read vendors | `SELECT` | `authenticated` | `org_id = current_staff_org_id()` | — |
| Org staff can insert vendors | `INSERT` | `authenticated` | — | `org_id = current_staff_org_id()` |
| Org staff can update vendors | `UPDATE` | `authenticated` | `org_id = current_staff_org_id()` | `org_id = current_staff_org_id()` |

`anon` has no table privileges. `authenticated` has `SELECT`, `INSERT`, and `UPDATE` only.

---

## 10. Table: `public.vendor_dispatches`

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` |
| `org_id` | `uuid` | NO | — | FK → `organizations.id` |
| `ticket_id` | `integer` | NO | — | FK → `tickets.id` |
| `vendor_id` | `uuid` | NO | — | FK → `vendors.id` |
| `access_token` | `uuid` | NO | `gen_random_uuid()` | unique magic-link token |
| `status` | `text` | YES | `'Dispatched'` | `Dispatched`, `Completed`, or `Revoked` |
| `work_notes` | `text` | YES | — |
| `proof_photo_url` | `text` | YES | — |
| `signed_off_by` | `text` | YES | — |
| `completed_at` | `timestamptz` | YES | — |
| `expires_at` | `timestamptz` | YES | `now() + interval '14 days'` |
| `revoked_at` | `timestamptz` | YES | — |
| `created_at` | `timestamptz` | YES | `now()` |

`expires_at` and `revoked_at` make magic links time-bounded and revocable. There is no DELETE policy or grant.

### RLS (org-scoped)

| Policy | Command | Role | Using | With check |
|---|---|---|---|---|
| Org staff can read vendor dispatches | `SELECT` | `authenticated` | `org_id = current_staff_org_id()` | — |
| Org staff can insert vendor dispatches | `INSERT` | `authenticated` | — | `org_id = current_staff_org_id()` |
| Org staff can update vendor dispatches | `UPDATE` | `authenticated` | `org_id = current_staff_org_id()` | `org_id = current_staff_org_id()` |

`anon` has no table privileges. External vendors never query this table directly.

---

## 11. Storage bucket: `incident-photos`

Public bucket, 512000 byte limit, jpeg/png/webp/gif.

| Policy | Command | Role | Check |
|---|---|---|---|
| Allow authenticated photo uploads | `INSERT` | `authenticated` | `bucket_id = 'incident-photos'` |
| Allow public photo viewing | `SELECT` | `public` | `bucket_id = 'incident-photos'` |
| Allow vendor dispatch proof uploads | `INSERT` | `anon` | bucket `incident-photos` and folder `vendor-dispatches` |

---

## 12. Functions and triggers

| Object | Purpose |
|---|---|
| `public.current_staff_org_id()` | Public `SECURITY INVOKER` wrapper around `private.current_staff_org_id()`, which reads `profiles.org_id` without re-entering profiles RLS |
| `public.profiles_assign_default_org()` | Assigns the default organization on profile write |
| `public.assign_row_org_id()` | Before insert/update of `org_id` on `sites` and `tickets`, fills the signed-in company and rejects a mismatched company |
| `public.log_ticket_compliance_changes()` | Inserts an audit row when `status`, `severity`, `assigned_to`, or `resolution_summary` changes |
| `public.prevent_audit_log_mutation()` | Blocks UPDATE/DELETE on `audit_logs` |
| `public.get_dispatch_by_token(p_token uuid)` | Public `SECURITY INVOKER` wrapper. Calls `private.get_dispatch_by_token` |
| `public.submit_vendor_signoff(...)` | Public `SECURITY INVOKER` wrapper. Calls `private.submit_vendor_signoff` |
| `private.get_dispatch_by_token(p_token uuid)` | `SECURITY DEFINER`. Returns a limited job payload for a valid, unexpired, unrevoked token |
| `private.submit_vendor_signoff(...)` | `SECURITY DEFINER`. Completes the dispatch, writes a timeline note, and appends an audit row. Does not resolve the ticket |
| `tickets_log_compliance_changes` | AFTER UPDATE trigger on `tickets` |
| `audit_logs_prevent_update` / `audit_logs_prevent_delete` | Append-only guards |
| `public.rls_auto_enable()` | Enables RLS on newly created `public` tables |

`anon` and `authenticated` can execute the two public dispatch wrappers. Trigger helpers are not executable by API roles. Direct table access for vendors remains closed. The `private` schema is not exposed through the REST API.

---

## 13. Applied migrations

| Version | Name |
|---|---|
| `20261220175247` | `enable_sites_rls_authenticated_staff` |
| `20261220175758` | `sites_rls_authenticated_read_insert` |
| `20261220180421` | `create_assets_registry_org_scoped` |
| `20261220180927` | `create_append_only_audit_logs` |
| `20261220181402` | `create_vendor_dispatch_magic_links` |
| `20261220181737` | `add_ticket_repair_cost_fields` |
| `20261220182102` | `harden_security_definer_and_rls` |
| `20261220182822` | `fix_current_staff_org_id_rls_recursion` |
| `20261220183414` | `org_isolate_sites_and_tickets` |
| `20261220183635` | `permanent_paper_trail_audit_logs` |

Vendor SQL (also runnable in the Supabase SQL Editor):

```sql
create table if not exists public.vendors (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id),
  company_name text not null,
  specialty text,
  contact_phone text,
  status text not null default 'Active',
  created_at timestamptz default now()
);

create table if not exists public.vendor_dispatches (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id),
  ticket_id int4 not null references public.tickets(id),
  vendor_id uuid not null references public.vendors(id),
  access_token uuid not null unique default gen_random_uuid(),
  status text default 'Dispatched',
  work_notes text,
  proof_photo_url text,
  signed_off_by text,
  completed_at timestamptz,
  expires_at timestamptz default (now() + interval '14 days'),
  revoked_at timestamptz,
  created_at timestamptz default now()
);
```

The live migration also enabled org-scoped RLS, revoked anonymous table access, and added the token RPCs.

Repair-cost SQL (also runnable in the Supabase SQL Editor):

```sql
alter table public.tickets
  add column if not exists labor_cost numeric(10,2) default 0,
  add column if not exists parts_cost numeric(10,2) default 0,
  add column if not exists parts_replaced text,
  add column if not exists is_warranty_claim boolean default false;
```

---

Company-isolation SQL (also runnable in the Supabase SQL Editor):

```sql
alter table public.sites enable row level security;

alter table public.sites
  add column if not exists org_id uuid references public.organizations(id);

alter table public.tickets
  add column if not exists org_id uuid references public.organizations(id);
```

The live migration also created `organizations` if missing, backfilled `profiles`, `sites`, and `tickets` into `YBMS Operations`, and replaced open staff policies with company-scoped SELECT / INSERT / UPDATE.

Paper-trail SQL (also runnable in the Supabase SQL Editor):

```sql
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid,
  ticket_id int4 references public.tickets(id),
  actor_email text,
  action text not null,
  created_at timestamptz default now()
);

alter table public.audit_logs enable row level security;
```

The live migration also kept the `details` payload column, allowed authenticated SELECT and INSERT only, blocked UPDATE and DELETE, and attached the ticket change trigger.

---

## 14. Remaining gaps

| Object | Status |
|---|---|
| Role-permission RLS beyond company membership | Later V3 slice |
| Realtime publication for company ticket feeds | Later V3 slice |
| Full multi-tenant admin provisioning | Later V3 slice |
