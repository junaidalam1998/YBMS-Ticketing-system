# YBMS Tech Stack

This document describes the **live V2.0** application as it exists in this repository. Package versions below are the **installed** versions from `package-lock.json`, with the ranges declared in `package.json`.

**App identity:** YBMS Incident Log — an internal incident and operations portal for property / facility staff.  
**Package name:** `ybms-app`  
**Declared package version:** `0.0.0`  
**Language:** JavaScript / JSX (no TypeScript application source)  
**Live backend:** Supabase project **YBMS DBMS** (`rardwjyrsddaqbzciwou`, region `ap-northeast-2`)  
**Docs last aligned to live DB:** 20 December 2026

---

## 1. Installed packages

### Runtime dependencies

| Package | `package.json` range | Installed (`package-lock.json`) | Role in this app |
|---|---|---|---|
| `react` | `^19.3.1` | `19.3.1` | UI library |
| `react-dom` | `^19.3.1` | `19.3.1` | DOM renderer (`createRoot`) |
| `@supabase/supabase-js` | `^2.119.2` | `2.119.2` | Auth, Postgres queries, Storage |
| `lucide-react` | `^1.81.0` | `1.81.0` | Icon set used in every screen |
| `qrcode.react` | `^4.2.0` | `4.2.0` | SVG QR codes for equipment stickers |
| `jspdf` | `^4.2.1` | `4.2.1` | Official incident dossier PDF export |

`@supabase/supabase-js@2.119.2` pulls these matching clients:

- `@supabase/auth-js` `2.119.2`
- `@supabase/functions-js` `2.119.2`
- `@supabase/postgrest-js` `2.119.2`
- `@supabase/realtime-js` `2.119.2`
- `@supabase/storage-js` `2.119.2`

The live app currently uses **Auth**, **PostgREST table queries**, and **Storage**. Realtime subscriptions and Edge Functions are installed as transitive packages and are unused.

### Dev dependencies

| Package | `package.json` range | Installed (`package-lock.json`) | Role in this app |
|---|---|---|---|
| `vite` | `^8.4.0` | `8.4.0` | Dev server and production bundler |
| `@vitejs/plugin-react` | `^6.3.0` | `6.3.0` | React Fast Refresh / JSX transform |
| `tailwindcss` | `^4.3.5` | `4.3.5` | Utility CSS |
| `@tailwindcss/vite` | `^4.3.5` | `4.3.5` | Official Tailwind v4 Vite plugin |
| `oxlint` | `^1.94.0` | `1.95.0` | Linter (`npm run lint`) |
| `@types/react` | `^19.3.0` | `19.3.3` | Present for editor/tooling; app source is JSX |
| `@types/react-dom` | `^19.3.0` | `19.3.0` | Present for editor/tooling; app source is JSX |

### npm scripts

| Script | Command | Purpose |
|---|---|---|
| `dev` | `vite` | Local development server |
| `build` | `vite build` | Production bundle |
| `lint` | `oxlint` | Lint with Oxlint |
| `preview` | `vite preview` | Preview the production build |

Oxlint config lives in `.oxlintrc.json` and enables the `react` and `oxc` plugins, with `react/rules-of-hooks` as an error.

### Packages that are **not** installed

The live V2 app has no router, no state library, no form library, no PDF library, no QR library, and no payment SDK. Navigation is in-component React state (`selectedTicketId`, `activeTab`, `isNewModalOpen`).

---

## 2. Folder structure

```
ybms-app/
├── .cursorrules                 # Agent / product rules for V3 work
├── .env                         # Local secrets (gitignored). Keys: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
├── .gitignore
├── .oxlintrc.json
├── index.html                   # Vite HTML shell; mounts #root; title is "ybms-app"
├── package.json
├── package-lock.json
├── README.md                    # Leftover Vite template README
├── vite.config.js
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── main.jsx                 # React 19 StrictMode entry; imports ./index.css and App
│   ├── index.css                # Tailwind v4 entry: @import "tailwindcss";
│   ├── App.css                  # Unused Vite template CSS (not imported by the live app)
│   ├── App.jsx                  # Auth gate, profile gate, incident feed, search, tabs, logout
│   ├── supabaseClient.js        # Single shared Supabase browser client
│   ├── assets/                  # Unused Vite template assets (hero.png, react.svg, vite.svg)
│   └── components/
│       ├── Login.jsx            # Email + password sign-in
│       ├── ProfileSetup.jsx     # First-login staff profile (full name + role)
│       ├── NewTicketModal.jsx   # Create incident + optional photo upload
│       ├── TicketDetail.jsx     # Incident detail, photo, timeline, resolve, asset history
│       ├── AssetRegistry.jsx    # Assets & Equipment tab, add equipment, QR stickers
│       ├── AssetForm.jsx        # Create equipment against a site
│       ├── AssetQrSticker.jsx   # Printable QR sticker
│       ├── AssetHistory.jsx     # Lifetime tickets for one asset
│       ├── AssetTicketHistory.jsx # Asset history panel on ticket detail
│       ├── NewTicketAssetFields.jsx # Site + optional equipment dropdowns
│       └── ExportReport.jsx     # Monthly CSV export UI (implemented; not mounted in App.jsx)
└── docs/                        # Product, schema, design, and progress documentation
```

### Live component graph

```
main.jsx
  └── App.jsx
        ├── Login.jsx                 (no session)
        ├── ProfileSetup.jsx          (session, incomplete profile)
        ├── NewTicketModal.jsx        (authenticated + profile complete)
        └── TicketDetail.jsx          (when a feed card is selected)

ExportReport.jsx exists on disk and was added in the V2 commit,
but App.jsx does not import or render it. CSV export is therefore
implemented in source and currently unreachable in the live UI.
```

There is **no React Router**. After login, `App.jsx` swaps views with local state.

---

## 3. Vite + Tailwind CSS v4 setup

### Vite

`vite.config.js`:

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
})
```

- ESM project (`"type": "module"` in `package.json`)
- React plugin for JSX / Fast Refresh
- Tailwind is wired through the **Vite plugin**, not PostCSS config files
- No `tailwind.config.js` and no `postcss.config.js` exist
- `index.html` loads `/src/main.jsx` as a module
- Viewport meta is `width=device-width, initial-scale=1.0` (mobile-first)

### Tailwind CSS v4

`src/index.css` is a single line:

```css
@import "tailwindcss";
```

`src/main.jsx` imports `./index.css`, so every utility class used in JSX is generated by Tailwind v4 at build/dev time. There is no custom `@theme` block, no custom color tokens, and no extra global CSS for the live UI.

`src/App.css` is leftover Vite starter CSS and is **not imported**.

---

## 4. Supabase client configuration

`src/supabaseClient.js`:

```js
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
```

| Item | Live value / behavior |
|---|---|
| Client factory | `createClient` from `@supabase/supabase-js` |
| URL env var | `VITE_SUPABASE_URL` |
| Key env var | `VITE_SUPABASE_ANON_KEY` (browser anon key) |
| Extra client options | None (default auth persistence / auto refresh) |
| Shared import | Every data screen imports `{ supabase }` from this module |
| Env file | `.env` at repo root; gitignored via `.gitignore` |
| Live project | YBMS DBMS (`rardwjyrsddaqbzciwou`) |
| Public tables | `sites`, `tickets`, `ticket_updates`, `profiles` |
| Storage bucket | `incident-photos` (public, 500 KB, jpeg/png/webp/gif) |

### Auth usage

| Call | Where |
|---|---|
| `supabase.auth.signInWithPassword({ email, password })` | `Login.jsx` |
| `supabase.auth.getSession()` | `App.jsx` on mount |
| `supabase.auth.onAuthStateChange(...)` | `App.jsx` session listener |
| `supabase.auth.signOut()` | `App.jsx` logout |

There is no public sign-up screen. Login copy states: “Authorized personnel only. Contact your administrator for access.”

### Data and storage usage

See `/docs/DATABASE_SCHEMA.md` for live tables, columns, RLS policies, and the `incident-photos` bucket.

The V2 client queries `profiles`, `tickets`, and `ticket_updates`, and uploads to `incident-photos`. The live database also has `public.sites` and unused ticket columns `site_id` and `assigned_to`. Authenticated staff can now read and write `sites` through RLS; the UI does not use that table yet.

---

## 5. Runtime architecture notes

- **Frontend:** React 19 SPA, Vite 8, Tailwind v4, lucide-react
- **Backend:** Supabase project YBMS DBMS (hosted Postgres 17 + Auth + Storage)
- **State:** Local React `useState` / `useMemo` / `useCallback` / `useEffect`
- **Auth gate:** Unauthenticated users see `Login`. Authenticated users without `profiles.full_name` and `profiles.role` see `ProfileSetup`. Everyone else sees the incident feed.
- **Ticket list query:** `tickets` `select('*')` ordered by `created_at` descending. Filtering, search, and severity sort happen in the browser.
- **Site identity in the UI:** free-text `tickets.site_name`. The `sites` table is live and RLS-protected, but unused by current screens.
- **Hard deletes:** None in the live client. Resolution is a status update to `Resolved`.

---

## 6. Locked stack for V3 work

Per `.cursorrules`, V3 must stay on:

- React (Vite, JavaScript/JSX)
- Tailwind CSS v4 (`@import "tailwindcss";` in `src/index.css`)
- `lucide-react`
- Supabase (`@supabase/supabase-js`)

Do not convert the app to TypeScript unless explicitly requested.
