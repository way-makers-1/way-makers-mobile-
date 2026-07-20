# Way Makers 1.0 — Complete Project Configuration & Credentials Reference
> **CRITICAL**: This file contains ALL sensitive keys, passwords, and service credentials for the Way Makers platform. Keep it PRIVATE and NEVER commit it to a public repository.

> **FOR AI ASSISTANTS (Antigravity / Gemini / Claude):** If you are setting up this codebase on a new machine, read this file FIRST. It contains everything you need to recreate `.env.local`, link the Git remote, configure Cloudflare, and understand the full architecture.

---

## 1. GitHub & Git Repository

| Setting | Value |
| :--- | :--- |
| **Remote URL** | `https://github.com/way-makers-1/way-makers.git` |
| **Primary Branch** | `main` |
| **Windows Git Path** | `C:\Program Files\Git\cmd\git.exe` |
| **Deployment Trigger** | Every push to `main` triggers automatic Cloudflare Pages build & deploy |

### Git Initialization Commands (New Machine)
```powershell
git init
git remote add origin https://github.com/way-makers-1/way-makers.git
git branch -M main
git pull origin main
npm install
```

---

## 2. Environment Variables (.env.local)

Copy the block below into a file named `.env.local` at the project root:

```env
# 1. Supabase Settings (Authentication, Storage, Profiles)
NEXT_PUBLIC_SUPABASE_URL=https://mqlltmrtmnelntpddxgd.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=***WJnc6p
SUPABASE_SERVICE_ROLE_KEY=***0

# 2. Neon PostgreSQL Database URL (Tasks Hub & Text Content)
NEON_DATABASE_URL=postgresql://neondb_owner:npg_wInGrY80JFjg@ep-proud-snow-asylvwcz.c-4.eu-central-1.aws.neon.tech/neondb?sslmode=require

# 3. CockroachDB Database URL (Notifications, Learning Hub, Coins, OTP Codes)
COCKROACH_DATABASE_URL=postgresql://ahmed:I-E38UBiz6ffUbQ4gie98w@way-makers-db-1-27239.j77.aws-eu-west-1.cockroachlabs.cloud:26257/defaultdb?sslmode=verify-full

# 4. LiveKit & Jitsi Video/Audio Call Settings
LIVEKIT_API_URL=wss://way-makers-5f3qaz81.livekit.cloud
LIVEKIT_API_KEY=APIj8mweaEBaVvU
LIVEKIT_API_SECRET=***OpE
NEXT_PUBLIC_JITSI_DOMAIN=meet.jit.si

# 5. Email Service (Resend OTP Codes)
RESEND_API_KEY=re_D9xbhnTd_HdTca2a7UDKL9rt8jbkjYi7G
RESEND_FROM_EMAIL="Way Makers <onboarding@resend.dev>"

# 6. Cloudflare R2 Assets Storage
CLOUDFLARE_ACCOUNT_ID=7ec018d1815e5a4e9c5d2e145e5d55d9
R2_ACCESS_KEY_ID=9d7a8f7bdbc759ea6bffa7de06fb83e2
R2_SECRET_ACCESS_KEY=***499b6082ae6a75221a2021ec
R2_BUCKET_NAME=way-makers-assets

# 7. Gemini AI Integration (Placeholder — not yet active)
GEMINI_API_KEY=placeholder_gemini_key

# 8. Cloudflare API Token (Pages deployment checks)
CLOUDFLARE_API_TOKEN=***oy7p470d95eef
```

---

## 3. Databases Architecture

### 3.1 Supabase (Auth + Storage + Profiles)
| Item | Value |
| :--- | :--- |
| **Dashboard URL** | `https://supabase.com/dashboard/project/mqlltmrtmnelntpddxgd` |
| **Project URL** | `https://mqlltmrtmnelntpddxgd.supabase.co` |
| **Anon Key** | `***WJnc6p` |
| **Service Role Key** | `***0` |
| **Used For** | User authentication (signUp/signIn), user profiles table, avatar/file uploads, real-time subscriptions |
| **Key Tables** | `auth.users`, `public.profiles` |

### 3.2 Neon PostgreSQL (Tasks Hub)
| Item | Value |
| :--- | :--- |
| **Connection String** | `postgresql://neondb_owner:npg_wInGrY80JFjg@ep-proud-snow-asylvwcz.c-4.eu-central-1.aws.neon.tech/neondb?sslmode=require` |
| **Username** | `neondb_owner` |
| **Password** | `npg_wInGrY80JFjg` |
| **Used For** | Active tasks, task comments, task submissions, task attachments |
| **Key Tables** | `public.profiles`, `public.tasks`, `public.task_comments`, `public.task_submissions` |

### 3.3 CockroachDB (Coins + Learning + Notifications + OTP)
| Item | Value |
| :--- | :--- |
| **Connection String** | `postgresql://ahmed:I-E38UBiz6ffUbQ4gie98w@way-makers-db-1-27239.j77.aws-eu-west-1.cockroachlabs.cloud:26257/defaultdb?sslmode=verify-full` |
| **Username** | `ahmed` |
| **Password** | `I-E38UBiz6ffUbQ4gie98w` |
| **Used For** | System notifications, user coins balance, learning/courses data, OTP verification codes |
| **Key Tables** | `public.profiles`, `public.otp_codes` |

### 3.4 Cloudflare D1 (SQL Archiver)
- Managed through Cloudflare Dashboard/Wrangler bindings
- No local env keys required
- Used for database archives every 6 months (historical Neon & CockroachDB entries)

### 3.5 Cloudflare R2 (Media Storage Bucket)
| Item | Value |
| :--- | :--- |
| **Account ID** | `7ec018d1815e5a4e9c5d2e145e5d55d9` |
| **Bucket Name** | `way-makers-assets` |
| **Access Key ID** | `9d7a8f7bdbc759ea6bffa7de06fb83e2` |
| **Secret Access Key** | `***499b6082ae6a75221a2021ec` |
| **Used For** | Large media files, PDF books, video records, user-uploaded attachments |

---

## 4. External Services & API Keys

### 4.1 LiveKit (Video/Audio Meetings)
| Item | Value |
| :--- | :--- |
| **Server URL** | `wss://way-makers-5f3qaz81.livekit.cloud` |
| **API Key** | `APIj8mweaEBaVvU` |
| **API Secret** | `***OpE` |

### 4.2 Jitsi (Fallback Video Calls)
| Item | Value |
| :--- | :--- |
| **Domain** | `meet.jit.si` |
| **Auth** | No API key needed (public free tier) |

### 4.3 Resend (Email / OTP)
| Item | Value |
| :--- | :--- |
| **API Key** | `re_D9xbhnTd_HdTca2a7UDKL9rt8jbkjYi7G` |
| **From Address** | `Way Makers <onboarding@resend.dev>` |

### 4.4 Cloudflare API Token
| Item | Value |
| :--- | :--- |
| **Token** | `***oy7p470d95eef` |
| **Used For** | Pages deployment status checks, CDN cache purge, edge log queries |

### 4.5 Gemini AI (Placeholder)
| Item | Value |
| :--- | :--- |
| **API Key** | `placeholder_gemini_key` (not yet activated) |

---

## 5. Platform Owner Account & Hardcoded Credentials

| Item | Value |
| :--- | :--- |
| **Owner Email** | `ahmedibrahimnmr@gmail.com` |
| **Owner Name** | `Ahmed Ibrahim` |
| **Owner Default Password** | `WayMakers2026` (case-insensitive in offline fallback) |
| **Owner Role** | `owner` (hardcoded in mock-data.ts + login routes + middleware) |
| **Profile Page Master Password** | `waymakers2026` (lowercase, used for profile edit security challenge) |
| **Secondary Test Account** | `4z5sv.3x@gmail.com` (Ahmad Albrai, role: member) |

### Owner Login Methods
1. **Tab 1 — [Direct Sign In]**: Email + password (`WayMakers2026` or any password set later)
2. **Tab 3 — [Owner Admin Command] Sovereign Portal**: Pre-fills owner email, requires password
3. **Tab 2 — [New Member Activation]**: BLOCKED for owner (security alert shown, redirects to Direct Sign In)

---

## 6. Cloudflare Pages Deployment Settings

| Setting | Value |
| :--- | :--- |
| **Framework Preset** | `Next.js` |
| **Build Command** | `npm run build` |
| **Root Directory** | `/` (Project Root) |
| **Output Directory** | `.next` |
| **Node.js Version** | `20.x` or higher |
| **Compatibility Flags** | `nodejs_compat` (REQUIRED for `pg` driver, `@supabase/ssr`, LiveKit SDK) |
| **Production URL** | `https://way-makers.pages.dev` |
| **Preview URL Pattern** | `https://<commit-hash>.way-makers.pages.dev` |

> **CRITICAL**: ALL environment variables from Section 2 MUST be mirrored in Cloudflare Pages Settings > Environment Variables for BOTH Production and Preview environments.

---

## 7. Tech Stack & Dependencies

| Layer | Technology | Version |
| :--- | :--- | :--- |
| **Framework** | Next.js | ^14.2.35 |
| **Language** | TypeScript | ^5.6.3 |
| **UI** | React | ^18.3.1 |
| **Styling** | Tailwind CSS | ^3.4.13 |
| **State Management** | Zustand | ^5.0.14 |
| **Auth** | Supabase Auth + SSR | ^2.45.4 / ^0.5.2 |
| **Database Clients** | pg (node-postgres) | ^8.22.0 |
| **Video/Audio** | LiveKit + Jitsi | ^2.20.0 / ^2.9.21 |
| **Email** | Resend API | via fetch |
| **Hosting** | Cloudflare Pages | Auto-deploy from GitHub |
| **Storage** | Cloudflare R2 | S3-compatible |
| **Testing** | Vitest + Playwright | ^4.1.9 / ^1.61.1 |

---

## 8. NPM Scripts Reference

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start local development server (http://localhost:3000) |
| `npm run build` | Production build (also used by Cloudflare Pages) |
| `npm run start` | Serve production build locally |
| `npm run lint` | ESLint check on src/ |
| `npm run type-check` | TypeScript type checking without emitting |
| `npm run test:unit` | Run Vitest unit tests |
| `npm run test:e2e` | Run Playwright E2E tests |
| `npm run format` | Prettier formatting on src/ |
| `npm run health-check` | Node.js health check script |

---

## 9. Project File Structure Overview

```
way-makers-fixed/
├── .env.local                  # Sensitive env vars (DO NOT COMMIT)
├── .env.example                # Template for new developers
├── PROJECT_CONFIG.md           # THIS FILE — full reference
├── SETUP_GUIDE.md              # Arabic setup guide for new machines
├── Important settings.md       # Arabic credentials reference
├── setup.ps1                   # Auto-installer (Node.js + Git + npm install)
├── push.ps1                    # One-click git add/commit/push script
├── next.config.mjs             # Next.js config with CSP headers
├── package.json                # Dependencies & scripts
├── tailwind.config.ts          # Tailwind CSS configuration
├── middleware.ts                # Auth middleware (session checks)
├── src/
│   ├── app/
│   │   ├── (app)/              # Authenticated app pages (dashboard, admin, profile, etc.)
│   │   ├── (auth)/login/       # Login page with 3-tab wizard
│   │   ├── api/                # API routes (auth, admin, tasks, coins, etc.)
│   │   └── pending-approval/   # Pending member approval page
│   ├── components/             # Reusable UI components
│   ├── lib/
│   │   ├── data/mock-data.ts   # Mock users & teams (offline/demo mode)
│   │   ├── data/store.ts       # Zustand global store
│   │   ├── db-sync.ts          # 3-database sync engine
│   │   ├── auth-utils.ts       # Auth helper utilities
│   │   ├── supabase/           # Supabase client factories
│   │   └── services/           # Service modules
│   └── tests/                  # E2E & unit tests
└── supabase/                   # Supabase migrations & config
```

---

## 10. Authentication Flow Summary

### Login Page Tabs (3 Tabs)
1. **[Direct Sign In] Registered Members** — For returning users with existing passwords
2. **[New Member Activation] First-Time Access** — For first-time setup (create password). BLOCKED for any account that already has a password set.
3. **[Owner Admin Command] Sovereign Portal** — Dedicated owner login, pre-fills owner email

### Security Rules
- Any account with an existing password attempting Tab 2 gets a Security Alert and is redirected to Tab 1 or Tab 3
- Owner default password: `WayMakers2026`
- Profile edits require current password verification (3-field security challenge)
- Profile master password for owner: `waymakers2026` (lowercase)

---

## 11. AI Assistant Verification Checklist

When setting up on a new machine, the AI assistant MUST:

1. Re-create `.env.local` using the exact keys from Section 2
2. Initialize git and link remote to `https://github.com/way-makers-1/way-makers.git`
3. Run `npm install` to install all dependencies
4. Run `npm run build` to verify zero compilation errors
5. Run `npm run dev` to test local development server
6. Verify Cloudflare Pages has `nodejs_compat` compatibility flag enabled
7. Verify ALL env vars are mirrored in Cloudflare Pages dashboard (Production + Preview)
8. Test owner login with `ahmedibrahimnmr@gmail.com` / `WayMakers2026`

---

## 12. Important Developer Notes

- **Language**: All UI text must be in English only (user preference)
- **Emojis**: Remove all emojis from code and UI (user preference)
- **Screen Readers**: Full ARIA support required — all inputs, buttons, and alerts must have proper labels
- **Mock Mode**: When Supabase is unavailable, the app falls back to localStorage-based mock authentication using `mockUsers` from `mock-data.ts`
- **3-Database Sync**: Profiles are synced across Supabase, Neon, and CockroachDB via `db-sync.ts`
- **Owner Hardcoding**: Owner email `ahmedibrahimnmr@gmail.com` is referenced in multiple files — search for it before making auth changes
