# YBMS Database Schema (Live)

This document describes the **real** Supabase project used by the app, inspected on 23 December 2026 through the Supabase MCP after the lean paper-trail cleanup.

| Item | Live value |
|---|---|
| Project name | YBMS DBMS |
| Project ref | `rardwjyrsddaqbzciwou` |
| Region | `ap-northeast-2` |
| Postgres | 17 |
| API URL env | `VITE_SUPABASE_URL` → `https://rardwjyrsddaqbzciwou.supabase.co` |

The live product scope is company isolation, the permanent audit log, staff assignment, and office Realtime. Asset Registry, Vendor Portal, and CapEx screens are out of scope.

---

## 1. Public tables

| Table | RLS | Rows (23 Dec 2026) | Used by client |
|---|---|---|---|
| `public.organizations` | enabled | 1 | Yes — tenant root and PDF header |
| `public.sites` | enabled | 2 | Yes |
| `public.tickets` | enabled | 2 | Yes |
| `public.ticket_updates` | enabled | 2 | Yes |
| `public.profiles` | enabled | 3 | Yes |
| `public.audit_logs` | enabled | 1 | Yes — permanent paper trail and official PDF export events |
| `public.vendors` | enabled | 1 | No — leftover from an earlier unused slice; retained because the table is not empty |
| `public.vendor_dispatches` | enabled | 1 | No — leftover from an earlier unused slice; retained because the table is not empty |

`public.assets` was empty and was dropped in `drop_empty_unused_assets_table` (`20261222210136`). `tickets.asset_id` remains as an unused nullable column with no foreign key.

```
auth.users 1 ──── 1 profiles
                 profiles.org_id → organizations.id

organizations 1 ──── * profiles
organizations 1 ──── * sites
organizations 1 ──── * tickets
organizations 1 ──── * audit_logs
organizations 1 ──── * vendors
organizations 1 ──── * vendor_dispatches

sites 1 ──── * tickets
tickets 1 ──── * ticket_updates
tickets 1 ──── * audit_logs
tickets 1 ──── * vendor_dispatches
vendors 1 ──── * vendor_dispatches

tickets.photo_url → incident-photos public URL
```

Seeded company: `YBMS Operations`.

---

## 2. Table: `public.organizations`

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` |
| `name` | `text` | NO | — |
| `created_at` | `timestamptz` | YES | `now()` |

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

RLS is enabled. Existing sites belong to `YBMS Operations`. Trigger `sites_assign_org_id` fills and checks `org_id` on insert and update.

### RLS (org-scoped)

| Policy | Command | Role | Using | With check |
|---|---|---|---|---|
| Org staff can read sites | `SELECT` | `authenticated` | `org_id = current_staff_org_id()` | — |
| Org staff can insert sites | `INSERT` | `authenticated` | — | `org_id = current_staff_org_id()` |
| Org staff can update sites | `UPDATE` | `authenticated` | `org_id = current_staff_org_id()` | `org_id = current_staff_org_id()` |

---

## 4. Table: `public.tickets`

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
| `assigned_to` | `text` | YES | — | Yes — stores the assigned staff `profiles.id` |
| `org_id` | `uuid` | NO | `current_staff_org_id()` | Yes — company that owns the ticket; FK → `organizations.id` |
| `asset_id` | `uuid` | YES | — | No — leftover column after the empty assets table was dropped |
| `labor_cost` | `numeric` | YES | `0` | No — leftover CapEx column |
| `parts_cost` | `numeric` | YES | `0` | No — leftover CapEx column |
| `parts_replaced` | `text` | YES | — | No — leftover CapEx column |
| `is_warranty_claim` | `boolean` | YES | `false` | No — leftover CapEx column |

Checks: `tickets_labor_cost_nonnegative`, `tickets_parts_cost_nonnegative`. Existing tickets belong to `YBMS Operations`. Trigger `tickets_assign_org_id` fills and checks `org_id`. Trigger `tickets_log_compliance_changes` writes an `audit_logs` row when `status`, `severity`, `assigned_to`, or `resolution_summary` changes.

Replica identity is `FULL`. `tickets` is in the `supabase_realtime` publication.

### RLS (org-scoped)

| Policy | Command | Role | Using | With check |
|---|---|---|---|---|
| Org staff can read tickets | `SELECT` | `authenticated` | `org_id = current_staff_org_id()` | — |
| Org staff can insert tickets | `INSERT` | `authenticated` | — | `org_id = current_staff_org_id()` |
| Org staff can update tickets | `UPDATE` | `authenticated` | `org_id = current_staff_org_id()` | `org_id = current_staff_org_id()` |

There is no DELETE policy. Authenticated DELETE is not granted.

---

## 5. Table: `public.ticket_updates`

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` |
| `ticket_id` | `integer` | YES | — |
| `author_email` | `text` | YES | — |
| `update_text` | `text` | NO | — |
| `created_at` | `timestamptz` | YES | `now()` |

Replica identity is `FULL`. `ticket_updates` is in the `supabase_realtime` publication.

### RLS (follows parent ticket company)

| Policy | Command | Role | Using | With check |
|---|---|---|---|---|
| Org staff can read ticket updates | `SELECT` | `authenticated` | parent `tickets.org_id = current_staff_org_id()` | — |
| Org staff can insert ticket updates | `INSERT` | `authenticated` | — | parent `tickets.org_id = current_staff_org_id()` |
| Org staff can update ticket updates | `UPDATE` | `authenticated` | parent `tickets.org_id = current_staff_org_id()` | parent `tickets.org_id = current_staff_org_id()` |

---

## 6. Table: `public.profiles`

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | `uuid` | NO | — |
| `email` | `text` | YES | — |
| `full_name` | `text` | NO | — |
| `role` | `text` | YES | `'Staff'` |
| `org_id` | `uuid` | NO | — | FK → `organizations.id` |

Trigger `profiles_assign_default_org` assigns the default company on profile insert and update.

### RLS

| Policy | Command | Role | Using | With check |
|---|---|---|---|---|
| Staff can read own org profiles | `SELECT` | `authenticated` | `id = auth.uid() or org_id = current_staff_org_id()` | — |
| Users can update own profile | `ALL` | `authenticated` | `auth.uid() = id` | `auth.uid() = id` |

---

## 7. Table: `public.audit_logs`

Append-only permanent paper trail.

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` |
| `org_id` | `uuid` | YES | — | FK → `organizations.id` |
| `ticket_id` | `integer` | YES | — | FK → `tickets.id` |
| `actor_email` | `text` | YES | — |
| `action` | `text` | NO | — | e.g. `ticket_fields_changed`, `dossier_exported` |
| `details` | `jsonb` | YES | — | Payload summary |
| `created_at` | `timestamptz` | YES | `now()` |

### RLS

| Policy | Command | Role | Using | With check |
|---|---|---|---|---|
| Org staff can read audit logs | `SELECT` | `authenticated` | `org_id = current_staff_org_id()` | — |
| Org staff can insert audit logs | `INSERT` | `authenticated` | — | `org_id = current_staff_org_id()` |

There are **no UPDATE or DELETE policies**. `authenticated` has `SELECT`, `INSERT`, `REFERENCES`, and `TRIGGER` only. `UPDATE`, `DELETE`, and `TRUNCATE` are revoked from `authenticated`. Triggers `audit_logs_prevent_update` and `audit_logs_prevent_delete` raise `audit_logs is append-only`.

---

## 8. Unused leftover tables

These tables are **not** used by the current app. They were left in place because they still contain rows.

### `public.vendors`

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` |
| `org_id` | `uuid` | NO | — |
| `company_name` | `text` | NO | — |
| `specialty` | `text` | YES | — |
| `contact_phone` | `text` | YES | — |
| `status` | `text` | NO | `'Active'` |
| `created_at` | `timestamptz` | YES | `now()` |

Org-scoped SELECT / INSERT / UPDATE policies remain. There is no DELETE policy.

### `public.vendor_dispatches`

| Column | Type | Null | Default |
|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` |
| `org_id` | `uuid` | NO | — |
| `ticket_id` | `integer` | NO | — |
| `vendor_id` | `uuid` | NO | — |
| `access_token` | `uuid` | NO | `gen_random_uuid()` |
| `status` | `text` | YES | `'Dispatched'` |
| `work_notes` | `text` | YES | — |
| `proof_photo_url` | `text` | YES | — |
| `signed_off_by` | `text` | YES | — |
| `completed_at` | `timestamptz` | YES | — |
| `expires_at` | `timestamptz` | YES | `now() + interval '14 days'` |
| `revoked_at` | `timestamptz` | YES | — |
| `created_at` | `timestamptz` | YES | `now()` |

Org-scoped SELECT / INSERT / UPDATE policies remain. There is no DELETE policy.

---

## 9. Storage bucket: `incident-photos`

Public bucket used for optional incident photo proof. Authenticated staff upload; public read remains for stored photo URLs.

---

## 10. Functions and triggers

| Object | Purpose |
|---|---|
| `public.current_staff_org_id()` | Public `SECURITY INVOKER` wrapper around `private.current_staff_org_id()`, which reads `profiles.org_id` without re-entering profiles RLS |
| `public.profiles_assign_default_org()` | Assigns the default organization on profile write |
| `public.assign_row_org_id()` | Before insert/update of `org_id` on `sites` and `tickets`, fills the signed-in company and rejects a mismatched company |
| `public.log_ticket_compliance_changes()` | Inserts an audit row when `status`, `severity`, `assigned_to`, or `resolution_summary` changes |
| `public.prevent_audit_log_mutation()` | Blocks UPDATE/DELETE on `audit_logs` |
| `tickets_log_compliance_changes` | AFTER UPDATE trigger on `tickets` |
| `sites_assign_org_id` / `tickets_assign_org_id` | Company assignment guards |
| `audit_logs_prevent_update` / `audit_logs_prevent_delete` | Append-only guards |

---

## 11. Realtime

`enable_office_sync_realtime` (`20261222210128`) set replica identity `FULL` on `tickets` and `ticket_updates` and added both tables to `supabase_realtime`. The app subscribes to `postgres_changes` on those tables and reloads the company feed.

---

## 12. Applied migrations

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
| `20261222210128` | `enable_office_sync_realtime` |
| `20261222210136` | `drop_empty_unused_assets_table` |

Office-sync SQL (also runnable in the Supabase SQL Editor):

```sql
alter table public.tickets replica identity full;
alter table public.ticket_updates replica identity full;

alter publication supabase_realtime add table public.tickets;
alter publication supabase_realtime add table public.ticket_updates;
```

Empty assets cleanup SQL (also runnable in the Supabase SQL Editor):

```sql
alter table public.tickets drop constraint if exists tickets_asset_id_fkey;
drop table if exists public.assets;
```

Company-isolation SQL (also runnable in the Supabase SQL Editor):

```sql
alter table public.sites enable row level security;

alter table public.sites
  add column if not exists org_id uuid references public.organizations(id);

alter table public.tickets
  add column if not exists org_id uuid references public.organizations(id);
```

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

The live paper-trail migration also kept the `details` payload column, allowed authenticated SELECT and INSERT only, blocked UPDATE and DELETE, and attached the ticket change trigger.

---

## 13. Remaining gaps

| Object | Status |
|---|---|
| Role-permission RLS beyond company membership | Later V3 slice |
| Full multi-tenant admin provisioning | Later V3 slice |
| Unused leftover `vendors` / `vendor_dispatches` rows | Retained; not empty, so not dropped |
| Unused leftover ticket cost / `asset_id` columns | Retained; unused by the current client |
