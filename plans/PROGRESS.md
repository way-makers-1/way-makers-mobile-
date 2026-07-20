# Way Makers 1.0 — Removed Removed Removed

> Removed Removed Removed Removed Removed Removed Removed. Removed Removed Removed Removed Removed Removed.
>
> **Removed Removed:** Removed Removed Removed Removed Removed SQL Removed Removed Removed RLS + Removed Seed

---

## 0. Removed Removed

- **Removed:** Removed Removed Removed Removed Removed.
- **Removed Removed:** Next.js (App Router) + Supabase + Tailwind CSS.
- **Removed:** Removed Removed Removed Removed Removed Removed Removed Removed 0 Removed.
- **Removed Removed:** Removed Removed (Accessibility) Removed Removed (Removed/Removed) Removed Removed Removed Removed Removed Removed Removed.
- **Removed Removed:** Node.js Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed NodeRemoved Removed Removed Removed Removed (mock) Removed Removed Removed Supabase.

---

## ✅ Removed 1 — Removed Removed Removed

**Removed:** Removed

Removed Removed Removed Removed Removed:

| Removed | Removed |
|---|---|
| `package.json` | Removed Removed + Removed (`dev`, `build`, `start`, `lint`, `type-check`) Removed (Next 14, React 18, Supabase, Tailwind, clsx). |
| `tsconfig.json` | Removed TypeScript Removed Removed `@/*` path alias Removed `./src/*`. |
| `next.config.mjs` | Removed Next.js Removed `reactStrictMode` Removed Removed. |
| `tailwind.config.ts` | Removed Removed Removed Removed tokens: Removed Removed Removed Removed Removed **Removed Removed Removed Removed (hub)**Removed Removed Removed. |
| `postcss.config.mjs` | Removed Tailwind + Autoprefixer. |
| `.gitignore` | Removed `node_modules`, `.next`, Removed env. |
| `.env.example` | Removed Removed Removed (Removed Supabase) Removed Removed Removed mock. |
| `next-env.d.ts` | Removed Removed Next. |
| `.eslintrc.json` | Removed ESLint (next/core-web-vitals). |

**Removed Removed:** Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed.

---

## ✅ Removed 2 — Removed Removed Removed (i18n)

**Removed:** Removed

Removed Removed Removed Removed Removed: *"Arabic and English must be first-class citizens — not a translated afterthought"* Removed *"instant switching, with correct RTL/LTR layout handling"*.

Removed:

| Removed | Removed |
|---|---|
| `src/lib/i18n/types.ts` | Removed `Locale` (`ar`/`en`)Removed Removed Removed Removed. |
| `src/lib/i18n/messages/ar.ts` | **Removed Removed Removed** (~250 Removed) Removed Removed Removed (nav., auth., dashboard., tasks., ...). |
| `src/lib/i18n/messages/en.ts` | Removed Removed Removed Removed Removed Removed (Removed Removed). |
| `src/lib/i18n/index.ts` | Removed `translate()` Removed Removed `{placeholders}` RemovedfallbackRemoved Removed Removed Removed. |
| `src/components/providers/I18nProvider.tsx` | Removed React Context: Removed Removed Removed cookieRemoved Removed `dir`/`lang` Removed `<html>` Removed Removed `useI18n()` hook. |

**Removed Removed Removed Removed Removed + RTL:**
- Removed Removed Removed `setState` Removed Removed Removed Removed.
- `useEffect` Removed `document.documentElement.dir = "rtl"|"ltr"` Removed`lang` — Removed Removed Removed Removed CSS Removed Removed.

---

## ✅ Removed 3 — Removed Removed Removed Removed Removed

**Removed:** Removed

Removed Removed Removed Removed (Removed Removed 0 Removed Removed: *"all accessible by default"*).

### 3.1 Removed Removed (globals.css)
- tokens Removed Removed **+ Removed Removed Removed** (`.wm-theme-contrast`) — Removed Removed "High contrast support".
- Removed Removed Removed (`focus-visible`) Removed Removed Removed.
- Removed `prefers-reduced-motion`.
- Removed Removed Removed (`padding-inline-start` Removed) Removed RTL Removed.

### 3.2 Removed

| Removed | Removed | Removed Removed Removed |
|---|---|---|
| **Button** | `ui/Button.tsx` | `<button>` Removed Removed `loading`/`disabled` Removed `aria-busy`/`aria-disabled`Removed 6 Removed Removed. |
| **Card / Header / Body / Footer** | `ui/Card.tsx` | Removed `as` Removed Removed (`section`/`article`)Removed Removed Removed Removed Removed Removed. |
| **Badge** | `ui/Badge.tsx` | 6 Removed Removed Removed Removed Removed. |
| **ProgressBar** | `ui/ProgressBar.tsx` | `role="progressbar"` + `aria-valuenow/min/max` — NVDA Removed. |
| **Input / Textarea / Select** | `ui/Input.tsx` | `FieldShell` Removed: Removed Removed (`htmlFor`/`id`)Removed `aria-describedby` Removed `role="alert"` Removed. |
| **SkipLink** | `a11y/SkipLink.tsx` | Removed Removed Removed Removed — Removed WCAG 2.4.1. |
| **LiveRegion** | `a11y/LiveRegion.tsx` | `aria-live="polite/assertive"` Removed Removed (Removed Removed). |
| **Modal** | `ui/Modal.tsx` | **Removed Removed Removed** (Tab Removed Removed Removed)Removed `role="dialog"`+`aria-modal`Removed Escape Removed Removed Removed Removed. |

Removed `cn()` (`lib/utils/cn.ts`) Removed Removed Removed Removed.

---

## ✅ Removed 4 — Removed Removed + Routing Removed Removed Removed12

**Removed:** Removed

Removed Removed Removed Removed 0 Removed Removed: *"True routing structure for every top-level area"* Removed *"Users must feel they entered a different environment when they move between sections."*

Removed Removed Removed Removed Removed12 Removed Removed Removed `(app)` Removed shell Removed (AppShell):

| Removed | Removed | Removed | Removed |
|---|---|---|---|
| **Removed Removed** | `/dashboard` | `(app)/dashboard/page.tsx` | Removed Removed: Removed Removed Removed (Removed/Removed/Removed)Removed Removed Removed Removed Removed (Removed Removed + Removed)Removed Removed Removed Removed Removed |
| **Removed Removed** | `/learning` | `(app)/learning/page.tsx` | Removed Removed Removed Removed + Removed Removed Removed Removed Removed (Removed Removed Removed Removed) |
| **Removed Removed** | `/english` | `(app)/english/page.tsx` | Removed Removed Removed Removed Removed Removed Removed (Removed/Removed/Removed/Removed)Removed Removed Removed A0–C2 |
| **Removed Removed** | `/tasks` | `(app)/tasks/page.tsx` | Removed (Removed / Removed Removed / Removed)Removed Removed Removed Removed Removed + Removed + Removed Removed |
| **Removed** | `/community` | `(app)/community/page.tsx` | Removed Removed (Removed/Removed/Removed/Removed/Removed)Removed Removed Removed Removed Removed |
| **Removed** | `/meetings` | `(app)/meetings/page.tsx` | Removed Removed Removed Removed Removed + Removed Removed Removed Removed/Removed Removed |
| **Removed Removed** | `/profile` | `(app)/profile/page.tsx` | Removed Removed Removed (Removed/Removed/Removed)Removed Removed Removed Removed |
| **Removed** | `/notifications` | `(app)/notifications/page.tsx` | Removed Removed Removed (Removed/Removed/Removed/Removed)Removed Removed Removed Removed Removed Removed |
| **Removed** | `/marketplace` | `(app)/marketplace/page.tsx` | Removed Removed Removed Removed (Removed/Removed/Removed/Removed) Removed Removed Removed |
| **Removed Removed** | `/knowledge` | `(app)/knowledge/page.tsx` | Removed + Removed Removed (Removed/Removed/Removed/Removed/Removed/Removed)Removed Removed Removed |
| **Removed Removed** | `/help` | `(app)/help/page.tsx` | Removed (Removed Removed / Removed Removed / Removed Removed Removed / Removed)Removed Removed Removed |
| **Removed Removed** | `/admin` | `(app)/admin/page.tsx` | Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed |

### Removed Removed
- **Removed 404** (`app/not-found.tsx`) — Removed "Removed Removed Removed" Removed Removed Removed.
- **Removed Button Removed** — Removed Removed `href` Removed Removed Link Removed Removed Removed Removed Removed Removed button Removed.
- Removed Removed Removed Removed Removed Removed (`hubForPath().accentVar`) Removed Removed Removed.

---

## ✅ Removed 5 — Removed Removed Removed SQL Removed + Removed RLS

**Removed:** Removed

Removed Removed Removed Removed 0 Removed Removed: *"Core database schema: users, teams, tasks, courses, coins, notifications"* Removed *"Row-level security policies on Supabase: members can only see their own data, team leads can see their team, admins see everything."*

Removed Removed Removed `supabase/`:

### `schema.sql` — Removed Removed (~700 Removed)

Removed Removed PostgreSQL 15+ (Supabase)Removed Removed:

#### Removed Removed
| Removed | Removed |
|---|---|
| `auth.uid()` | Removed UUID Removed Removed Removed JWT |
| `current_user_role()` | Removed Removed Removed (member/team_lead/admin) |
| `current_user_team_id()` | Removed Removed Removed |
| `is_team_member(team_uuid)` | Removed Removed Removed Removed Removed |
| `is_admin()` | Removed Removed Removed Removed Removed |
| `update_updated_at_column()` | Removed Removed Removed `updated_at` |
| `award_coins(...)` | Removed Removed Removed Removed Removed |
| `calculate_reliability(...)` | Removed Removed Removed |

#### Removed

| Removed | Removed | Removed |
|---|---|---|
| **A — Removed Removed** | `teams`, `profiles`, `user_goals`, `achievements`, `user_achievements` | Removed Removed Removed (Removed Removed auth.users)Removed Removed Removed |
| **B — Removed Removed** | `workspaces`, `tasks`, `task_comments`, `task_attachments` | Removed Removed Removed (Removed Removed Removed)Removed Removed Removed |
| **C — Removed Removed** | `learning_paths`, `courses`, `lessons`, `course_progress`, `lesson_progress`, `assessments`, `assessment_results`, `english_levels`, `bookmarks` | Removed Removed Removed Removed Removed Removed Removed Removed Removed |
| **D — Removed** | `community_posts`, `post_replies`, `post_likes`, `events`, `event_rsvps`, `challenges`, `challenge_completions` | Removed Removed Removed Removed Removed |
| **E — Removed** | `meetings`, `meeting_attendance`, `meeting_notes` | Removed Removed Removed Removed Removed Removed Removed |
| **F — Removed** | `notifications`, `notification_settings` | Removed Removed RealtimeRemoved Removed Removed Removed Removed |
| **G — Removed** | `coins_ledger`, `seasons` | Removed Removed Removed (Removed Removed) |
| **H — Removed** | `marketplace_items`, `purchases` | Removed Removed Removed Removed |
| **I — Removed Removed** | `knowledge_articles` | Removed Removed Removed |
| **J — Removed Removed** | `faqs`, `support_tickets` | Removed Removed Removed Removed |

#### Removed RLS
- **Removed Removed** Removed `ENABLE ROW LEVEL SECURITY`
- Removed Removed Removed Removed + Removed Removed
- Removed Removed Removed Removed Removed + Removed Removed Removed
- Removed Removed Removed Removed Removed Removed/catalog
- Removed Removed Removed **Supabase Realtime** (`ALTER PUBLICATION`)
- trigger Removed Removed Removed Removed Removed Removed Removed Removed

### `seed.sql` — Removed Removed

Removed `mock-data.ts` Removed Removed RemovedUUIDs:
- 2 Removed + 4 Removed + 4 Removed + 4 Removed + 5 Removed Removed
- Removed + Removed + Removed + Removed + Removed + Removed + Removed + FAQ

---

## ⏭️ Removed Removed (Removed)

1. ~~**Removed Removed + Routing** Removed Removed Removed12 + shell Removed + Auth middleware.~~ ✅
2. ~~**Removed Supabase + Removed mock** + Removed Removed Removed/Removed + Removed Removed.~~ ✅
3. ~~**Removed Removed Removed SQL Removed** Removed Removed RLS.~~ ✅
4. ~~**Removed Removed 1 Removed:** Removed Removed Removed Removed Removed Removed (Removed Removed Removed LocalStorage).~~ ✅
5. ~~**Removed Removed 2:** Removed Removed (Removed Removed: Removed Removed Removed Removed Removed/Removed Removed Removed).~~ ✅
6. **Removed Removed 3:** Removed Removed (Removed Removed + Removed Removed).
7. **README + Removed Removed.**

(Removed Removed Removed Removed Removed Removed Removed.)
