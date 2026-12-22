# YBMS Design System (Live V2.0)

Re-verified against the current component source on 23 December 2026 for the lean paper-trail screens: company header, assignment, My Assigned Tickets, System Paper Trail, and official PDF.

Extracted from the Tailwind classes currently used in:

- `src/App.jsx`
- `src/components/Login.jsx`
- `src/components/ProfileSetup.jsx`
- `src/components/NewTicketModal.jsx`
- `src/components/TicketDetail.jsx`
- `src/components/ExportReport.jsx`

New V3 screens should reuse these tokens so the product stays visually consistent. There is no custom Tailwind theme; everything below is stock Tailwind v4 palette + utilities.

---

## 1. Visual identity

| Token | Live usage |
|---|---|
| Product name in UI | **YBMS Incident Log** (header), **YBMS** (login) |
| Company name in header | Amber subtitle under the product name (`text-amber-200/90`) |
| Mood | Internal operations console: slate neutrals, amber accent, high-contrast status color |
| Page background | `bg-slate-50` |
| Primary text | `text-slate-900` |
| Secondary text | `text-slate-600` / `text-slate-500` |
| Muted text | `text-slate-400` |
| Brand mark | `ShieldAlert` in amber on a dark slate tile |
| Accent | Amber (`amber-400` / `amber-300`) for the primary header CTA and logo highlight |
| Dark chrome | `bg-slate-900` header and primary buttons |

---

## 2. Color palette

### Neutrals (structure)

| Class | Role |
|---|---|
| `bg-slate-50` | App / auth page background |
| `bg-slate-50/70` | Modal header, dashed photo dropzone |
| `bg-slate-100` | Ticket ID chips, photo frame |
| `bg-slate-200` / `bg-slate-200/80` | Tab track |
| `bg-slate-800` / `bg-slate-800/80` | Logout button |
| `bg-slate-900` | Header, primary buttons, timeline dots, auth logo tile |
| `bg-slate-900/60` | Modal overlay |
| `border-slate-200` | Cards, modal, timeline |
| `border-slate-200/80` | Nested description panels |
| `border-slate-300` | Inputs, secondary buttons |
| `border-slate-700` / `border-slate-800` | Header controls / header bottom edge |
| `text-slate-900` | Headings, input text |
| `text-slate-800` | Strong body |
| `text-slate-700` | Labels, secondary buttons |
| `text-slate-600` | Supporting copy |
| `text-slate-500` | Meta |
| `text-slate-400` | Placeholders, icons, timestamps |
| `text-slate-200` | Header logout label |
| `text-white` | Header text, primary button text |

### Accent (amber)

| Class | Role |
|---|---|
| `bg-amber-400` | Header “+ Log Crisis” button |
| `hover:bg-amber-300` | Header CTA hover |
| `text-amber-400` | Logo icon |
| `bg-amber-400/15` `border-amber-400/30` | Header logo tile |
| `text-slate-950` | Text on amber CTA |

### Severity

Defined identically in `App.jsx` (`SEVERITY_BADGE`) and `TicketDetail.jsx` (`SEVERITY_STYLES`):

| Severity | Classes |
|---|---|
| Critical | `bg-red-100 text-red-800 border-red-200` |
| High | `bg-amber-100 text-amber-800 border-amber-200` |
| Normal | `bg-sky-100 text-sky-800 border-sky-200` |
| Fallback | `bg-slate-100 text-slate-800 border-slate-200` |

Active-tab icon uses `text-red-600`. Active count pill: `bg-red-100 text-red-700`.

### Status

Defined identically in `App.jsx` (`STATUS_BADGE`) and `TicketDetail.jsx` (`STATUS_STYLES`):

| Status | Classes |
|---|---|
| Open | `bg-rose-50 text-rose-700 border-rose-200` |
| In Progress | `bg-amber-50 text-amber-700 border-amber-200` |
| Resolved | `bg-emerald-50 text-emerald-700 border-emerald-200` |
| Fallback | `bg-slate-100 text-slate-700 border-slate-200` |

Resolved-tab icon: `text-emerald-600`. Resolved count pill: `bg-emerald-100 text-emerald-700`.

### Feedback

| Kind | Classes |
|---|---|
| Error banner | `bg-red-50 border-red-200 text-red-700` + `AlertTriangle` / `AlertCircle` in `text-red-600` |
| Success banner | `bg-emerald-50 border-emerald-200 text-emerald-800` + `CheckCircle2` in `text-emerald-600` |
| Resolution panel | `bg-emerald-50/80 border-emerald-200` with `text-emerald-800` label and `text-emerald-950` body |
| Resolved-card fix preview | `text-emerald-800 bg-emerald-50/80 border-emerald-200/80` |
| Required asterisk | `text-red-500` |

---

## 3. Typography

| Element | Classes |
|---|---|
| Auth page title | `text-2xl font-bold tracking-tight text-slate-900` |
| App header title | `text-base sm:text-lg font-bold tracking-tight leading-none` |
| Detail incident title | `text-xl sm:text-2xl font-bold text-slate-900 leading-snug` |
| Feed card title | `text-base sm:text-lg font-bold text-slate-900` |
| Section heading | `text-base sm:text-lg font-bold text-slate-900` |
| Form label | `block text-sm font-medium text-slate-700` |
| Body / inputs | `text-base sm:text-sm` (16px on mobile to avoid iOS zoom; 14px from `sm`) |
| Meta / timestamps | `text-xs text-slate-400` or `text-slate-500` |
| Ticket ID | `font-mono text-xs font-bold` |
| Uppercase section kicker | `text-xs font-semibold uppercase tracking-wide text-slate-500` |
| Helper copy | `text-xs text-slate-500` |
| Auth footer | `text-xs text-slate-400` |

Font family is the Tailwind default sans stack. No custom webfont is loaded.

---

## 4. Badges and chips

### Severity / status pills

Shared pattern:

```
text-xs font-semibold px-2.5 py-0.5 rounded-full border   /* feed cards */
text-xs font-semibold px-2.5 py-1   rounded-full border   /* detail header */
```

Always include the matching background, text, and border color from the tables above.

### Ticket ID chip

Feed / detail header strip:

```
font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700
```

Detail card variant uses `px-2.5 py-1 rounded-md`.

### Count pills (tabs)

```
rounded-full px-2 py-0.5 text-xs font-bold
```

- Active: `bg-red-100 text-red-700`
- Resolved: `bg-emerald-100 text-emerald-700`

---

## 5. Buttons

### Primary dark (forms, submit)

```
inline-flex / flex justify-center items-center gap-2
rounded-lg bg-slate-900 px-4 py-2.5   /* or py-2 / py-3 on auth */
text-sm font-semibold text-white shadow-sm
hover:bg-slate-800
disabled:opacity-50 or disabled:opacity-60
disabled:cursor-not-allowed
transition-colors
```

Used for: Sign In, Save & Continue, Create Ticket, Add Update.

Login also adds:

```
focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900
```

The login card includes a secondary **Try the demo workspace** button (`border-slate-300`, white fill) under Sign In. Demo mode shows an amber banner: `bg-amber-50 border-amber-200 text-amber-900`.

### Primary accent (header create)

```
inline-flex items-center gap-1.5 rounded-lg
bg-amber-400 px-3 sm:px-3.5 py-2
text-xs sm:text-sm font-semibold text-slate-950 shadow-sm
hover:bg-amber-300 transition-colors
```

Label in the live header: `+ Log Crisis` with a `Plus` icon (`stroke-[2.5]`).

### Success (resolve)

```
inline-flex items-center gap-2 rounded-lg
bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm
hover:bg-emerald-700
disabled:opacity-50 disabled:cursor-not-allowed transition-colors
```

### Secondary / outline

```
rounded-lg border border-slate-300 bg-white
px-3.5 py-2 or px-4 py-2.5
text-sm font-medium text-slate-700
hover:bg-slate-50
disabled:opacity-50 transition-colors
```

Used for: Back to Feed, Cancel, Export CSV, Remove photo.

### Header logout (dark outline)

```
inline-flex items-center gap-1.5 rounded-lg
border border-slate-700 bg-slate-800/80 px-3 py-2
text-xs sm:text-sm font-medium text-slate-200
hover:bg-slate-800 hover:text-white transition-colors
```

Logout label is `hidden sm:inline`; the icon remains on mobile.

### Icon-only / quiet

Modal close:

```
rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700
disabled:opacity-50 transition-colors
```

### Tabs (segmented control)

Track:

```
inline-grid grid-cols-2 rounded-xl bg-slate-200/80 p-1 w-full sm:w-auto
```

Active tab:

```
bg-white text-slate-900 shadow-sm
```

Inactive tab:

```
text-slate-600 hover:text-slate-900
```

Shared tab button:

```
flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all
```

### Feed card (full-width button)

```
w-full text-left bg-white hover:bg-slate-50/90
rounded-2xl border border-slate-200 hover:border-slate-300
p-4 sm:p-5 shadow-2xs transition-all group
```

Trailing `ChevronRight` uses `group-hover:text-slate-700 group-hover:translate-x-0.5`.

---

## 6. Form controls

### Text input / select (with leading icon)

```
block w-full rounded-lg border border-slate-300 bg-white
py-2.5 pl-9 pr-3          /* modal; auth uses pl-10 pr-3 */
text-base sm:text-sm text-slate-900 placeholder-slate-400
focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10
```

Auth screens use `pl-10` because the icon inset is `pl-3.5`.

### Search input

```
block w-full rounded-xl border border-slate-300 bg-white
py-2 pl-9 pr-9 text-base sm:text-sm
...
focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10
```

Leading `Search` icon; trailing clear `X` when the query is non-empty.

### Textarea

```
block w-full rounded-lg border border-slate-300 bg-white p-3
text-base sm:text-sm text-slate-900 placeholder-slate-400
focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10
```

### Photo picker

Dashed dropzone label:

```
flex-1 flex items-center gap-2.5 rounded-lg
border border-dashed border-slate-300 bg-slate-50/70
hover:bg-slate-100/70 px-3.5 py-2.5 text-sm text-slate-700
cursor-pointer transition-colors
```

Native file input is `sr-only`. Accept `image/*`, `capture="environment"`.

### Month select (ExportReport)

```
rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2
text-xs sm:text-sm font-medium text-slate-700 shadow-2xs
focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10
```

### Leading icon pattern

```
pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3
/* icon: h-4 w-4 text-slate-400 */
```

---

## 7. Surfaces, radius, shadow

| Surface | Classes |
|---|---|
| Standard card | `bg-white rounded-2xl border border-slate-200 shadow-sm` |
| Feed / empty / loading card | `bg-white rounded-2xl border border-slate-200` + `shadow-2xs` on feed cards |
| Auth card | `bg-white py-8 px-6 shadow-sm border border-slate-200 rounded-2xl sm:px-10` |
| Nested panel | `rounded-xl bg-slate-50 border border-slate-200/80 p-4` |
| Modal sheet | `bg-white rounded-t-2xl sm:rounded-2xl shadow-xl border border-slate-200` |
| Header | `sticky top-0 z-30 bg-slate-900 text-white border-b border-slate-800 shadow-sm` |
| Logo tile (header) | `h-9 w-9 rounded-lg` |
| Logo tile (auth) | `h-12 w-12 rounded-xl bg-slate-900` |

Radius language: `rounded-lg` for controls, `rounded-xl` for search/tabs/banners, `rounded-2xl` for cards and modals, `rounded-full` for badges.

Shadow language: `shadow-2xs` on feed cards and search, `shadow-sm` on header/auth/detail cards, `shadow-xl` on the modal.

---

## 8. Layout and mobile-first patterns

### Page chrome

- App shell: `min-h-screen bg-slate-50 text-slate-900 flex flex-col`
- Content width: `max-w-5xl mx-auto px-4 sm:px-6`
- Detail column: `max-w-3xl mx-auto`
- Auth column: `sm:max-w-md`, centered with `min-h-screen ... justify-center px-4 py-12 sm:px-6 lg:px-8`
- Header height: `h-16`
- Main padding: `py-6`
- Vertical rhythm: `space-y-5` on feed and detail; `space-y-4` inside forms/cards; `space-y-3` on ticket lists

### Breakpoints actually used

The live UI is mobile-first and mainly uses `sm:`:

| Pattern | Mobile | `sm:` and up |
|---|---|---|
| Header user meta | Hidden | `hidden sm:block` name · role |
| Logout text | Icon only | `hidden sm:inline` “Logout” |
| Header CTA type | `text-xs` `px-3` | `sm:text-sm` `sm:px-3.5` |
| Tabs + search | Stacked `flex-col` | `sm:flex-row sm:items-center sm:justify-between` |
| Tabs width | `w-full` | `sm:w-auto` |
| Search width | `w-full` | `sm:w-80` |
| Modal alignment | Bottom sheet `items-end` `p-0` | Centered dialog `sm:items-center sm:p-4` |
| Modal radius | `rounded-t-2xl` | `sm:rounded-2xl` |
| Modal width | `w-full` | `sm:max-w-lg` |
| Site + severity | `grid-cols-1` | `sm:grid-cols-2` |
| Modal actions | `flex-col-reverse` full-width buttons | `sm:flex-row sm:justify-end`, `sm:w-auto` |
| Card padding | `p-4` | `sm:p-5` / detail `sm:p-6` |
| Input type size | `text-base` | `sm:text-sm` |

`lg:px-8` appears only on Login and Profile Setup.

### Modal behavior

```
fixed inset-0 z-50 flex items-end sm:items-center justify-center
bg-slate-900/60 backdrop-blur-[1px] p-0 sm:p-4
```

Sheet: `max-h-[92vh] flex flex-col overflow-hidden`. Form body: `overflow-y-auto`.

### Timeline

```
ol.relative.border-l-2.border-slate-200.ml-2.5.space-y-5
dot: absolute -left-[7px] top-1.5 h-3 w-3 rounded-full bg-slate-900 ring-4 ring-white
```

### Empty / loading

Centered card, `Loader2` with `animate-spin`, short title + helper sentence. Full-page session check is a centered spinner row: `Checking session...`.

### Touch / overflow

- Cards and primary actions are full-width on small screens
- Titles use `truncate` in the feed
- Header title uses `truncate` + `min-w-0`
- Photo preview: `w-full max-h-96 object-cover`

---

## 9. Icons (`lucide-react`)

Default icon size is `h-4 w-4`. Larger marks: header logo `h-5 w-5`, auth logo `h-7 w-7`, loading `h-5 w-5` / `h-6 w-6`.

| Icon | Where |
|---|---|
| `ShieldAlert` | Login logo, app header logo |
| `Mail`, `Lock`, `AlertCircle` | Login |
| `UserCheck`, `User`, `Briefcase` | Profile Setup |
| `Plus`, `LogOut`, `Search`, `X`, `ChevronRight` | App chrome / feed |
| `MapPin`, `Clock`, `AlertTriangle`, `CheckCircle2`, `Loader2` | Feed, detail, forms |
| `Building2`, `FileText`, `Camera` | New ticket modal |
| `ArrowLeft`, `User`, `Send`, `FileCheck2`, `Image` | Ticket detail |
| `Download`, `Calendar` | ExportReport |
| `ScrollText`, `FileDown`, `UserPlus`, `UserCheck` | System Paper Trail, official PDF, Assign To, My Assigned Tickets |

Icon color defaults to the surrounding text, or `text-slate-400` when used as a field adornment.

---

## 10. Copy and labeling patterns

- Product voice is operational: “Log Crisis”, “Active Crises”, “My Assigned Tickets”, “Resolved Archive”, “Assign To”, “Incident Timeline”, “Photo Proof”, “System Paper Trail”, “Print / Save Official PDF”
- Reporter stamp: `{full_name} ({role})`
- Ticket reference: `#{id}`
- Required fields marked with `*` in `text-red-500`
- Optional fields marked `(optional)` in `text-slate-400 font-normal`
- Auth restriction line: “Authorized personnel only. Contact your administrator for access.”

---

## 11. Rules for new V3 UI

1. Keep `bg-slate-50` pages, white `rounded-2xl` cards, slate-900 primary actions, amber only for the highest-priority create action.
2. Reuse the severity and status badge maps exactly; add new statuses with the same `text-xs font-semibold px-2.5 py-0.5 rounded-full border` pattern.
3. Keep mobile `text-base` inputs and `sm:text-sm` from the `sm` breakpoint up.
4. Keep bottom-sheet modals on small screens (`items-end`, `rounded-t-2xl`) and centered dialogs from `sm`.
5. Use lucide-react only; do not introduce a second icon set.
6. Prefer status changes and archive views over destructive actions.
7. Match existing focus rings: `focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10`.
