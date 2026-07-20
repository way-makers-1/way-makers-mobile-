# Way Makers — Project Configuration & Credentials Backup
> **IMPORTANT FOR AI ASSISTANT:** This file is a permanent configuration backup of the Way Makers project. If you are starting a new session or configuring a fresh codebase, read this file immediately. Use it to re-create the local `.env.local` file and re-link the Git repository to the remote origin.

---

## 🔗 1. GitHub & Git Repository Settings
- **Remote Repository URL:** `https://github.com/way-makers-1/way-makers.git`
- **Primary Branch:** `main`
- **Windows Git Executable Path:** `C:\Program Files\Git\cmd\git.exe`

### AI Initialization Commands
To re-initialize git in the new codebase, run:
```powershell
& "C:\Program Files\Git\cmd\git.exe" init
& "C:\Program Files\Git\cmd\git.exe" remote add origin https://github.com/way-makers-1/way-makers.git
& "C:\Program Files\Git\cmd\git.exe" branch -M main
```

---

## 🔑 2. Environment Variables (.env.local)
Re-create the `.env.local` file in the root of the project with the following exact keys and values:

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

# 7. Gemini AI Integration (Placeholder)
GEMINI_API_KEY=placeholder_gemini_key

# 8. Cloudflare API Token (Pages deployment checks)
CLOUDFLARE_API_TOKEN=***oy7p470d95eef
```

---

## 🗄️ 3. Databases Architecture Details
- **Supabase URL:** `https://mqlltmrtmnelntpddxgd.supabase.co`
  - *Usage:* User profiles, avatars, files uploads, and basic Auth.
- **Neon (PostgreSQL):** `postgresql://neondb_owner:npg_wInGrY80JFjg@ep-proud-snow-asylvwcz.c-4.eu-central-1.aws.neon.tech/neondb?sslmode=require`
  - *Usage:* Active Tasks, comments, task submissions.
- **CockroachDB:** `postgresql://ahmed:I-E38UBiz6ffUbQ4gie98w@way-makers-db-1-27239.j77.aws-eu-west-1.cockroachlabs.cloud:26257/defaultdb?sslmode=verify-full`
  - *Usage:* System notifications, user coins balance, active courses/learning data, and OTP codes (`public.otp_codes` table).
- **Cloudflare D1 (SQL Archiver):** Used for database archives every 6 months (historical Neon & CockroachDB entries).
- **Cloudflare R2 Bucket:** `way-makers-assets`
  - *Usage:* Large media files, PDF books, and video records.

---

## ☁️ 4. Cloudflare Pages Deployment & Build Specifications
This project is configured for Automated CI/CD Deployment via **Cloudflare Pages** linked to the GitHub repository.

### 🛠️ Build & Project Settings in Cloudflare Dashboard:
- **Framework Preset:** `Next.js`
- **Build Command:** `npm run build`
- **Root Directory:** `/` (Project Root)
- **Output Directory:** `.next`
- **Node.js Version:** `20.x` or higher (Set `NODE_VERSION` environment variable to `20` if needed).

### ⚡ Critical Compatibility Flags (Runtime Requirements):
To ensure seamless server-side execution for PostgreSQL database clients (`pg`), `@supabase/ssr`, and LiveKit SDKs in the Cloudflare Edge/Workers runtime, you **MUST** enable the following flag in Cloudflare Pages:
- **Compatibility Flags:** Add **`nodejs_compat`** under *Settings > Functions > Compatibility Flags*.

### 🔐 Cloudflare Environment Variables & API Token:
All variables defined in `.env.local` (Section 2) MUST be mirrored exactly in the Cloudflare Pages project settings under *Settings > Environment Variables* (for both **Production** and **Preview** environments).
- **Cloudflare API Token (`CLOUDFLARE_API_TOKEN`):** Used by CI/CD scripts and automated health checks to verify deployment status, purge CDN cache upon release, and query edge logs via the Cloudflare API.

### 🌐 Preview vs. Production URLs (Removed Removed Removed Removed Removed Removed Removed):
When deploying to Cloudflare Pages via GitHub, the platform generates two distinct types of URLs:
1. **Preview / Deployment URLs (Removed Removed Removed Removed):** 
   - *Example Formats:* `https://<commit-hash>.way-makers.pages.dev` or `https://<branch-name>.way-makers.pages.dev`
   - *Purpose:* Generated automatically for every git commit or pull request. Used strictly for testing, quality assurance, and staging verification without affecting active users.
2. **Production Platform URL (Removed Removed Removed Removed):** 
   - *Example Formats:* `https://way-makers.pages.dev` and the custom domain attached to the project (e.g., `https://waymakers.org`).
   - *Deployment Policy:* Yes, all changes merged into the primary branch (`main`) that pass the build compilation (`npm run build`) and E2E security verification are automatically published and served live on this official production domain.

---

## 🤖 5. AI Verification checklist
When setting up the new codebase, the AI assistant must:
1. Re-create the `.env.local` file at the root using the keys above.
2. Initialize local git config and link `origin` to `https://github.com/way-makers-1/way-makers.git`.
3. Run `npm install` to install dependencies.
4. Run `npm run build` to verify there are no compilation errors.
5. Run the Playwright test suite `npx playwright test` to ensure E2E authentication and dashboard functionalities remain fully operational.
6. Verify and maintain Cloudflare Pages specifications, ensuring `nodejs_compat` is documented for backend database driver compatibility.
