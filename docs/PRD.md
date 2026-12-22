# YBMS Product Requirements Document

**Product:** YBMS — internal company incident paper trail  
**Audience:** Property management firms and commercial facility operators that need a durable staff record of site incidents  
**Live version documented here:** V2.0 complete; V3.0 paper-trail slices in progress  
**Live backend:** Supabase project YBMS DBMS (`rardwjyrsddaqbzciwou`)  
**Document date:** 23 December 2026

YBMS is an **internal company incident paper trail**. Staff log what happened, who reported it, who owns the follow-up, what was done, and how it closed. The V3 product is limited to company isolation, role permissions, unchangeable audit logs with PDF export, real-time office sync, and staff assignment. Generic helpdesk chat, self-serve SaaS billing, asset registries, vendor magic links, and CapEx dashboards are outside this roadmap.

---

## 1. Problem

Building staff log site failures (pumps, lifts, generators, electrical, water) and need a durable record of:

- What happened, where, and how severe it was
- Who reported it and which staff member is assigned
- What field updates followed
- Photo proof from the site
- How it was resolved, including root cause
- A system paper trail that cannot be quietly rewritten

V1 and V2 delivered that incident log for a single staff group. V3 turns the same log into a company-scoped paper trail: each firm sees only its own sites and tickets, history cannot be quietly rewritten, assigned work is visible to the owner, and the office feed stays current without a manual refresh.

---

## 2. Users and roles

Live roles, chosen during Profile Setup:

| Role | Intended use |
|---|---|
| Building Manager | Site oversight, incident logging, assignment, resolution |
| Caretaker | On-site reporting and updates |
| Technician | Field diagnosis and repair notes |
| Admin | Staff administration and company membership |

Access is **admin-provisioned staff login**. The login screen has no public registration.

V2 stores role on `profiles` and stamps it onto tickets and timeline notes. V3 uses that role to restrict actions. Screens are not yet fully role-gated until the Role Permissions slice ships.

---

## 3. Completed V1.0 — Incident Log MVP

Git: `c34ac3a` — *Initial working MVP of YBMS ticketing system*

### 3.1 Authentication

- Email + password sign-in against Supabase Auth
- Session restore on load and auth-state listener
- Sign out from the header
- Unauthenticated users only see Login

### 3.2 Incident feed

- Sticky dark header branded **YBMS Incident Log**
- **+ Log Crisis** opens the create modal
- Tabs: **Active Crises** (`status !== 'Resolved'`) and **Resolved Archive**
- Live counts on both tabs
- Search across title, unit/zone, site name, and ticket id
- Active list sorted Critical → High → Normal, then newest first
- Cards show id, severity badge, status badge, timestamp, title, site, unit/zone
- Resolved cards preview the resolution summary

### 3.3 Create incident

Required: site, unit/zone, title, severity (`Critical` / `High` / `Normal`, default `High`)  
Optional: description  
On create: `status = 'Open'`  
V1 stamped `created_by` with the signed-in email

### 3.4 Incident detail

- Back to feed
- Severity, status, timestamps, site / unit, reporter, description
- Chronological **Incident Timeline** from `ticket_updates`
- Post a timeline update
- **Mark as Resolved** requires a resolution summary (root cause / fix)
- Already-resolved tickets can update the resolution note

### 3.5 Platform

- React + Vite + Tailwind CSS v4 + lucide-react
- Supabase Auth + `tickets` + `ticket_updates`
- Mobile-first layout, bottom-sheet create modal on small screens

---

## 4. Completed V2.0 — Profiles, photo proof, reporting

Git: `66c6910` — *V2: Added photo uploads, staff profiles, and monthly CSV reports*

### 4.1 Staff profiles

- After login, users without `full_name` and `role` must complete **Profile Setup**
- Fields: full name (required), role (required; default Building Manager)
- Profile upserted to `profiles` on the Auth user id
- Header shows `full name · role`
- New tickets and timeline notes stamp `Full Name (Role)` instead of email

### 4.2 Photo proof

- Optional camera/file image on create (`accept="image/*"`, `capture="environment"`)
- Upload to Storage bucket `incident-photos` under `tickets/{timestamp}-{id}.{ext}`
- Public URL saved on `tickets.photo_url`
- Ticket Detail shows **Attached Photo Proof** with tap-to-open full image

### 4.3 Monthly CSV reports

- Component `ExportReport.jsx` builds a UTF-8 BOM CSV for a selected month
- Columns: ID, Date, Site, Unit/Zone, Title, Severity, Status, Reported By, Resolution Summary
- Filename: `YBMS-Report-YYYY-MM.csv`
- **Live UI gap:** `App.jsx` does not import or render `ExportReport`. The export exists in source from the V2 commit and is currently unreachable in the running app until it is mounted.

### 4.4 What V2 did not change

- Still a single-tenant incident log
- No company isolation, role-gated screens, PDF dossiers, or live office sync
- No hard deletes
- `In Progress` badge styles exist; no control writes that status

---

## 5. Current product boundaries

In scope today:

- Staff authentication
- Profile completion
- Company-scoped incident list, search, create, inspect, update, and resolve
- Optional photo proof
- Staff assignment and **My Assigned Tickets**
- Permanent System Paper Trail and official PDF export
- Real-time office sync for tickets and timeline updates
- CSV export logic (unmounted)

Out of scope today:

- Resident / tenant self-service portal
- In-app chat
- Payments
- Native mobile apps
- Asset registries, vendor portals, and CapEx dashboards

---

## 6. V3.0 — Internal company incident paper trail

V3 keeps the V2 incident log as the operational core and adds the slices below. Each slice must preserve audit integrity: **no hard-delete of tickets, timeline rows, or logs**. Use status states such as `Archived`, `Invalid`, and `Resolved`.

Stack remains locked: React (Vite, JSX), Tailwind CSS v4, lucide-react, Supabase.

### 6.1 Company Isolation

**Goal:** One deployment can hold more than one operating company, and staff only see their own paper trail.

Requirements:

- `organizations` as the company root (`id`, `name`, `created_at`)
- `profiles`, `sites`, and `tickets` carry `org_id` referencing `organizations.id`
- Existing rows are backfilled into a default company
- Row Level Security is enabled on `sites`
- Only authenticated staff whose `profiles.org_id` matches the row can view sites and view or log tickets
- Cross-company reads and writes fail closed
- The signed-in company name appears in the app header
- New sites and tickets attach the signed-in `org_id`
- No public self-serve signup; admins provision staff into a company

Success: Firm A staff never see Firm B sites or tickets, and every staff session shows the company they belong to.

### 6.2 Role Permissions

**Goal:** The same company log is usable by managers, caretakers, technicians, and admins without giving every role the same powers.

Requirements:

- Roles remain `Building Manager`, `Caretaker`, `Technician`, and `Admin`
- Caretakers and technicians can log incidents and post timeline updates
- Building Managers and Admins can resolve incidents and correct resolution notes
- Admins can manage staff membership inside their company
- UI hides actions the signed-in role cannot perform
- Postgres policies enforce the same limits so a crafted client request cannot bypass the screen
- Role is still stamped on tickets and timeline notes as `Full Name (Role)`

Success: a caretaker can open and update a crisis, and only a manager or admin can close it.

### 6.3 Unchangeable Audit Logs + PDF Export

**Goal:** Compliance-grade history that cannot be quietly rewritten, plus a shareable incident packet.

Requirements:

- Append-only `audit_logs` (`id`, `org_id`, `ticket_id`, `actor_email`, `action`, `created_at`)
- Authenticated staff can SELECT and INSERT only; UPDATE and DELETE are blocked
- A PostgreSQL trigger logs changes to ticket `status`, `severity`, `assigned_to`, and `resolution_summary`
- Ticket Detail shows the chronological System Paper Trail
- **Print / Save Official PDF** exports header facts, timeline, resolution, assignment, and audit excerpt
- Dossier generation is itself an audited event (`dossier_exported`)
- Existing timeline notes remain; the audit log is the system-level trail beside them

Success: an owner or inspector can download a dossier and reconcile it against an immutable event log.

### 6.4 Real-Time Office Sync + Staff Assignment

**Goal:** The office feed stays current, and each incident has a named owner inside the company.

Requirements:

- The incident feed, ticket detail, and timeline subscribe to Supabase Realtime `postgres_changes` on `tickets` and `ticket_updates`
- A ticket created or updated by one staff member appears for other signed-in staff in the same company without a manual refresh
- Ticket Detail has an **Assign To** dropdown populated from `profiles` in the same `org_id`
- Assignment writes `tickets.assigned_to` and is recorded on the paper trail
- The dashboard has a **My Assigned Tickets** tab
- Sync respects company isolation
- A dropped connection recovers by reloading the current company feed

Success: a manager in the office sees a caretaker’s new crisis, assignment, and later resolution without reloading the page.

---

## 7. Explicitly out of scope

The following are **Out of Scope** for V3 and must not be designed or built as part of this roadmap:

- **Asset and equipment registries**, including QR stickers and asset lifecycle screens
- **Vendor directories and vendor magic links**
- **CapEx, repair-cost, and warranty dashboards**
- **Generic self-serve billing**
- **Stripe** (or any payment processor) checkout, subscriptions, customer portal, invoices-as-SaaS, metered billing, or plan upgrades
- Public marketing site / self-serve trial signup
- Resident consumer app
- Generic team chat / helpdesk inbox product

YBMS is an internal company paper trail. Tenant onboarding is admin-provisioned. Commercial terms, if any, live outside this application.

---

## 8. Non-functional requirements

| Area | Requirement |
|---|---|
| Integrity | No hard deletes of tickets, timeline rows, or audit rows |
| Security | Supabase Auth + RLS; company isolation; role limits enforced in Postgres |
| Devices | Mobile-first field use; camera capture already established in V2 |
| UX | Match `/docs/DESIGN_SYSTEM.md` |
| Modularity | Components stay under 200 lines; split views under `src/components/` |
| Docs | Schema changes update `/docs/DATABASE_SCHEMA.md`; completed slices update `/docs/PROGRESS.md` |
| Language | JavaScript/JSX unless TypeScript is explicitly requested |

---

## 9. Release map

| Version | Theme | Status |
|---|---|---|
| V1.0 | Incident log MVP | Complete |
| V2.0 | Profiles, photo proof, CSV report component | Complete (CSV UI unmounted) |
| V3.0 | Company isolation, role permissions, audit logs + PDF, real-time office sync, staff assignment | In progress |

Implementation order for V3 should follow `/docs/PROGRESS.md`. Billing/Stripe remains out of scope for every version on this roadmap.
