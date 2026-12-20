# YBMS Product Requirements Document

**Product:** YBMS — Incident Log today; Enterprise System of Record in V3  
**Audience:** Large property management firms and commercial home-service operators (HVAC, MEP, facility maintenance)  
**Live version documented here:** V2.0 (repository `main`, commits `c34ac3a` V1 MVP and `66c6910` V2)  
**Live backend:** Supabase project YBMS DBMS (`rardwjyrsddaqbzciwou`)  
**Document date:** 20 December 2026

YBMS is an operational **System of Record**: long-term incident history, physical asset lifecycle, vendor accountability, and compliance. It is an internal staff system. Generic helpdesk chat and self-serve SaaS billing are outside the product.

---

## 1. Problem

Building staff currently log site failures (pumps, lifts, generators, electrical, water) and need a durable record of:

- What happened, where, and how severe it was
- Who reported it and what field updates followed
- Photo proof from the site
- How it was resolved, including root cause

V1 and V2 delivered that incident log. V3 expands the same record into assets, vendors, immutable audit history, cost/warranty, and multi-tenant organizations.

---

## 2. Users and roles

Live V2 roles, chosen during Profile Setup:

| Role | Intended use |
|---|---|
| Building Manager | Site oversight, incident logging, resolution |
| Caretaker | On-site reporting and updates |
| Technician | Field diagnosis and repair notes |
| Admin | Staff administration (role label only in V2; no separate admin console yet) |

Access is **admin-provisioned staff login**. The login screen has no public registration.

V2 stores role on `profiles` and stamps it onto tickets and timeline notes. It does not yet hide screens by role.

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
- No asset registry, vendors, costs, warranties, PDF dossiers, or organizations
- No hard deletes
- `In Progress` badge styles exist; no control writes that status
- Create-ticket still stores a free-text `site_name`; the live `sites` table is unused by the UI

### 4.5 Live database facts that V2 does not yet use

Inspected from the live YBMS DBMS project:

- Table `public.sites` (`id`, `name`, `location`) with `tickets.site_id` foreign key
- Ticket column `assigned_to`
- `sites` RLS is enabled; authenticated staff can SELECT / INSERT / UPDATE after migration `enable_sites_rls_authenticated_staff`
- Storage bucket `incident-photos` is public, 500 KB max, jpeg/png/webp/gif only

These objects are documented in `/docs/DATABASE_SCHEMA.md`. Wiring the UI to `sites` is V3 registry work, not a completed V2 feature.

---

## 5. Current product boundaries (V2)

In scope today:

- Staff authentication
- Profile completion
- Create, list, search, inspect, update, and resolve incidents
- Optional photo proof
- CSV export logic (unmounted)
- Live `sites` table with authenticated read/write RLS (no UI yet)

Out of scope today:

- Resident / tenant self-service portal
- In-app chat
- Payments
- Native mobile apps
- Multi-organization tenancy

---

## 6. V3.0 — Enterprise System of Record

V3 keeps the V2 incident log as the operational core and adds five enterprise slices. Each slice must preserve audit integrity: **no hard-delete of tickets, assets, or logs**. Use status states such as `Archived`, `Invalid`, and `Resolved`.

Stack remains locked: React (Vite, JSX), Tailwind CSS v4, lucide-react, Supabase.

### 6.1 QR-Linked Asset & Equipment Registry

**Goal:** Every maintainable physical asset is a durable record, not a free-text unit/zone string.

Requirements:

- Registry of equipment (pumps, lifts, generators, HVAC plant, electrical panels, and similar)
- Reuse or extend the live `public.sites` table (`id`, `name`, `location`) instead of free-text `tickets.site_name` alone
- Fields sufficient for lifecycle tracking: identity, site, location/zone, category, manufacturer/model, serial, install date, status
- Unique QR code per asset that opens the asset record (and recent incident history) on a phone
- Ability to link a new or existing incident to an asset
- Asset status changes are recorded; assets are archived, never deleted
- Feed/search can find incidents by asset identity as well as site and unit/zone

Success: a technician can scan a QR code on site and see the asset’s identity and incident history without typing a unit name.

### 6.2 External Vendor Dispatch Magic Links

**Goal:** Outside contractors can receive a job, update progress, and leave evidence without becoming full staff users.

Requirements:

- Vendor directory (company, trade, contact, status)
- Dispatch an incident to a vendor
- Time-bounded **magic link** that opens a limited vendor view of that job
- Vendor can post status notes and photo proof through the link
- Staff retain ownership of resolution; vendor actions appear on the incident timeline
- Links expire and can be revoked; vendor access never grants the full staff console
- Vendor records are deactivated/archived, never hard-deleted

Success: a manager can dispatch a lift contractor and later prove who was sent, when, and what the vendor reported.

### 6.3 Immutable Audit Logs & PDF Incident Dossiers

**Goal:** Compliance-grade history that cannot be quietly rewritten, plus a shareable incident packet.

Requirements:

- Append-only audit log for security- and record-relevant events (create, status change, assignment, vendor dispatch, resolution, asset edits, cost entries, membership changes)
- Each entry stores actor, timestamp, entity, action, and before/after or payload summary
- Audit rows are never updated or deleted from the application
- **PDF Incident Dossier** for a single ticket: header facts, photo proof, timeline, resolution, linked asset, vendor activity, costs if present, and audit excerpt
- Dossier generation is itself an audited event
- Existing timeline notes remain; audit log is the system-level trail beside them

Success: an owner or inspector can download a dossier and reconcile it against an immutable event log.

### 6.4 Repair Cost & Warranty Ledger

**Goal:** Tie money and warranty coverage to the same incident and asset record.

Requirements:

- Cost lines on an incident and/or asset: labor, parts, vendor invoice, tax, currency, date, vendor
- Warranty records on assets: provider, coverage start/end, terms, claim status
- Flag when a repair falls inside warranty
- Ledger entries are corrected by reversing/adjusting entries or status, not by silent deletion
- Totals visible on asset history and incident dossier
- Monthly operational export extends beyond V2 CSV to include cost fields where authorized

Success: management can answer what a recurring pump failure has cost and whether warranty should have covered the last repair.

### 6.5 Admin-Provisioned Multi-Tenant Organizations

**Goal:** One deployment can serve multiple property-management firms or operating companies with hard data isolation.

Requirements:

- `organizations` (or equivalent) as the tenant root
- Staff membership belongs to an organization; tickets, assets, vendors, costs, and audit logs are tenant-scoped
- Admins provision organizations and invite/create staff; **no public self-serve signup**
- Row Level Security enforces tenant isolation in Postgres and Storage
- Cross-tenant reads/writes fail closed
- Organization offboarding archives the tenant; operational history is retained

Success: Firm A staff never see Firm B sites, assets, vendors, or dossiers.

---

## 7. Explicitly out of scope

The following are **Out of Scope** for V3 and must not be designed or built as part of this roadmap:

- **Generic self-serve billing**
- **Stripe** (or any payment processor) checkout, subscriptions, customer portal, invoices-as-SaaS, metered billing, or plan upgrades
- Public marketing site / self-serve trial signup
- Resident consumer app
- Generic team chat / helpdesk inbox product

YBMS is sold and operated as an enterprise system. Tenant onboarding is admin-provisioned. Commercial terms, if any, live outside this application.

---

## 8. Non-functional requirements

| Area | Requirement |
|---|---|
| Integrity | No hard deletes of tickets, assets, logs, cost lines, or audit rows |
| Security | Supabase Auth + RLS; magic links scoped and expiring; tenant isolation in V3 |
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
| V3.0 | Enterprise System of Record (five slices above) | Planned |

Implementation order for V3 should follow `/docs/PROGRESS.md`. Billing/Stripe remains out of scope for every version on this roadmap.
