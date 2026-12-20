# YBMS Progress

Status of the live app versus the V3 internal company incident paper trail.  
Checked items are present in the current repository files unless a note says otherwise.

Last scanned: 21 December 2026  
Live commits: `c34ac3a` (V1 MVP), `66c6910` (V2)  
Live backend: Supabase project YBMS DBMS (`rardwjyrsddaqbzciwou`)

---

## V1.0 — Incident Log MVP

- [x] Vite + React + Tailwind CSS v4 project shell (`vite.config.js`, `src/index.css`, `src/main.jsx`)
- [x] Shared Supabase browser client (`src/supabaseClient.js` using `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`)
- [x] Email/password staff login (`src/components/Login.jsx`)
- [x] Session restore and auth-state listener (`src/App.jsx`)
- [x] Sign out from the header
- [x] Auth gate: unauthenticated users only see Login
- [x] Demo workspace on the login screen for sample data without a staff password (`src/lib/demoMode.js`, `src/lib/demoStore.js`)
- [x] Session persists in `localStorage` and survives browser tab switches
- [x] Incident feed loaded from `tickets` ordered by `created_at` descending
- [x] Active Crises vs Resolved Archive tabs with live counts
- [x] Search by title, unit/zone, site name, and ticket id
- [x] Active feed sorted by severity (Critical → High → Normal), then newest first
- [x] Severity badges: Critical, High, Normal
- [x] Status badges: Open, In Progress, Resolved
- [x] Create incident modal (`src/components/NewTicketModal.jsx`) with site, unit/zone, title, severity, description
- [x] New tickets insert with `status: 'Open'`
- [x] Ticket detail view (`src/components/TicketDetail.jsx`)
- [x] Chronological incident timeline from `ticket_updates`
- [x] Post timeline updates
- [x] Mark as Resolved with required resolution summary
- [x] Update resolution summary on an already resolved ticket
- [x] Mobile-first layout, sticky header, bottom-sheet create modal
- [x] No hard-delete actions for tickets or timeline rows

---

## V2.0 — Profiles, photo proof, CSV reports

- [x] Staff profile gate after login (`src/components/ProfileSetup.jsx`)
- [x] Profile fields: full name + role (`Building Manager`, `Caretaker`, `Technician`, `Admin`)
- [x] `profiles` read in `App.jsx` and upsert in `ProfileSetup.jsx`
- [x] Header shows staff full name and role
- [x] Header shows the signed-in company name
- [x] Reporter / timeline author stamp uses `Full Name (Role)`
- [x] Optional photo proof on create (`accept="image/*"`, camera capture)
- [x] Upload to Storage bucket `incident-photos` with unique `tickets/…` object path
- [x] Persist public photo URL on `tickets.photo_url`
- [x] Ticket Detail renders attached photo proof
- [x] Monthly CSV export component (`src/components/ExportReport.jsx`) with month picker, UTF-8 BOM, and `YBMS-Report-YYYY-MM.csv` download
- [ ] Mount `ExportReport` in the live `App.jsx` UI — **component exists; App.jsx does not import or render it**

### V2 notes carried into V3

- `In Progress` is styled in badge maps; no live control writes that status
- `ExportReport.jsx` performs no Supabase query; it expects the tickets array from the parent
- Role is stored and displayed; screens are not yet role-restricted
- CSV export columns today: ID, Date, Site, Unit/Zone, Title, Severity, Status, Reported By, Resolution Summary
- UI still writes free-text `tickets.site_name` and does not read `public.sites` or `tickets.site_id`

---

## Live database alignment (20 December 2026)

Inspected with Supabase MCP against YBMS DBMS.

- [x] Document live tables: `sites`, `tickets`, `ticket_updates`, `profiles`
- [x] Document live columns, primary keys, foreign keys, and Storage bucket `incident-photos`
- [x] Document existing RLS policies on `profiles`, `tickets`, `ticket_updates`, and `storage.objects`
- [x] Confirm `public.sites` had RLS enabled and **no policies**
- [x] Apply migration `enable_sites_rls_authenticated_staff` (`20261220175247`)
- [x] Apply migration `sites_rls_authenticated_read_insert` (`20261220175758`)
- [x] Enable RLS on `sites` and allow authenticated users to SELECT and INSERT
- [x] Re-check advisors: `sites` “RLS Enabled No Policy” finding cleared
- [x] Verify `/docs/DATABASE_SCHEMA.md` against the live database
- [x] Build a V2/V3 UI that reads and writes `public.sites` instead of free-text site names only
- [x] Use unused live column `tickets.site_id` in the client
- [x] Use unused live column `tickets.assigned_to` in the client — written when a vendor is dispatched

---

## V3.0 — Internal company incident paper trail

Work these slices in order. After each slice: ship SQL in the Supabase editor, update `/docs/DATABASE_SCHEMA.md`, and check the slice off here.

### Slice 1 — Company Isolation

- [x] Enable RLS on `sites`
- [x] `organizations` table (`id`, `name`, `created_at`)
- [x] `org_id` on `profiles`, `sites`, and `tickets`, with existing rows backfilled to `YBMS Operations`
- [x] RLS so only authenticated staff in the same `org_id` can view sites and view or log tickets (`org_isolate_sites_and_tickets`, `20261220183414`)
- [x] Header shows the signed-in company name
- [x] Update `/docs/DATABASE_SCHEMA.md` and this file
- [ ] Admin provisioning of organizations and staff — no public self-serve signup
- [ ] Organization offboarding archives the tenant and retains history

### Slice 2 — Role Permissions

- [ ] Caretakers and technicians can log incidents and post timeline updates
- [ ] Building Managers and Admins can resolve incidents
- [ ] Admins can manage staff membership inside their company
- [ ] UI hides actions the signed-in role cannot perform
- [ ] Postgres policies enforce the same role limits

### Slice 3 — Unchangeable Audit Logs & PDF Export

- [x] Append-only `audit_logs`; application never updates or deletes rows
- [x] Record actor, timestamp, entity, action, and payload summary for record-relevant events
- [x] SQL migration + RLS (insert/select only for authorized staff) (`create_append_only_audit_logs`, `20261220180927`)
- [x] Ticket trigger logs changes to `status`, `severity`, `assigned_to`, and `resolution_summary`
- [x] Chronological System Paper Trail at the bottom of ticket detail
- [x] Print / Save Official PDF button for managers to archive or share the incident record
- [x] Audit the dossier generation event (`dossier_exported`)
- [x] Reaffirm append-only RLS and the ticket change trigger (`permanent_paper_trail_audit_logs`, `20261220183635`)
- [x] Update `/docs/DATABASE_SCHEMA.md` and this file

### Slice 4 — Real-Time Office Sync

- [ ] Company-scoped Realtime subscription on the incident feed, ticket detail, and timeline
- [ ] A ticket created or updated by one staff member appears for other staff in the same company without a manual refresh
- [ ] Sync respects company isolation and role permissions
- [ ] Dropped connections recover by reloading the current company feed

### V3 close-out

- [x] Re-scan live database and confirm `/docs/DATABASE_SCHEMA.md` matches production (21 December 2026)
- [x] Re-scan after company isolation and confirm `/docs/DATABASE_SCHEMA.md` still matches production (21 December 2026)
- [ ] Re-scan again after each remaining V3 slice and confirm `/docs/DATABASE_SCHEMA.md` still matches production
- [ ] Confirm `/docs/DESIGN_SYSTEM.md` still matches new screens
- [ ] Confirm `/docs/PRD.md` V3 acceptance criteria are met

---

## Out of scope (do not schedule)

- [ ] ~~Generic self-serve billing~~ — **Out of Scope**
- [ ] ~~Stripe checkout, subscriptions, customer portal, or plan upgrades~~ — **Out of Scope**
- [ ] ~~Public self-serve trial signup~~ — **Out of Scope**
- [ ] ~~Resident consumer app~~ — **Out of Scope**
- [ ] ~~Generic helpdesk chat product~~ — **Out of Scope**
- [ ] ~~Asset and equipment registries~~ — **Out of Scope**
- [ ] ~~Vendor directories and vendor magic links~~ — **Out of Scope**
- [ ] ~~CapEx, repair-cost, and warranty dashboards~~ — **Out of Scope**

---

## Documentation set

- [x] `/docs/TECH_STACK.md`
- [x] `/docs/DATABASE_SCHEMA.md`
- [x] `/docs/DESIGN_SYSTEM.md`
- [x] `/docs/PRD.md`
- [x] `/docs/PROGRESS.md`
