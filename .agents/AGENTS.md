# Way Makers — Project Memory (AGENTS.md)
> Removed Removed Removed Removed Removed Removed. Removed Removed Removed Removed.
> Removed Removed: 2026-06-26

---

## 🗂️ 1. Removed Removed Removed

- **Removed Removed:** Way Makers (Removed Removed Removed)
- **Removed:** Removed Removed Removed Removed Removed Removed
- **Framework:** Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **Removed Removed:** `main`
- **Removed GitHub:** `https://github.com/way-makers-1/way-makers.git`
- **Removed:** Cloudflare Pages (Auto-Deploy Removed Removed push Removed main)
- **Removed:** Removed (RTL) + Removed (LTR) — Removed i18n Removed

---

## 🏗️ 2. Removed Removed Removed

### Removed Removed — Supabase
- **Removed:** Removed (Auth)Removed Removed Removed (profiles)Removed Removed Removed Removed
- **URL:** `https://mqlltmrtmnelntpddxgd.supabase.co`
- **Removed:** Removed Removed Removed Removed Supabase Storage Removed

### Removed Removed — Neon (PostgreSQL)
- **Removed:** Removed (Tasks)Removed Removed Removed
- **Connection:** `postgresql://neondb_owner:npg_wInGrY80JFjg@ep-proud-snow-asylvwcz.c-4.eu-central-1.aws.neon.tech/neondb?sslmode=require`

### Removed Removed — CockroachDB
- **Removed:** Removed Removed Removed Removed Removed OTP
- **Connection:** `postgresql://ahmed:I-E38UBiz6ffUbQ4gie98w@way-makers-db-1-27239.j77.aws-eu-west-1.cockroachlabs.cloud:26257/defaultdb?sslmode=verify-full`
- **Removed OTP:** `public.otp_codes` (id, email, code, expires_at, attempts, resend_count, last_sent_at)

### Removed Removed Removed Removed — Cloudflare R2 & D1
- **Cloudflare D1 (Removed Removed SQL):** Removed Removed Removed Removed Removed Removed 6 Removed (Removed Removed Removed Removed Removed Removed).
- **Cloudflare R2 (Removed Removed):** Removed Removed **Removed** Removed Removed Removed Removed Removed Removed Removed Removed. Removed Removed Removed Removed Removed Removed Removed Removed.
- **Account ID:** `7ec018d1815e5a4e9c5d2e145e5d55d9`
- **R2 Bucket:** `way-makers-assets`

---

## 📏 3. Removed Removed Removed Removed

### 3.1 Removed Removed (Removed 6 Removed)
- Removed Removed Removed Removed Removed Neon (Removed) RemovedCockroachDB (Removed Removed) Removed Removed Removed Removed **Cloudflare D1** Removed Removed Removed.
- Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed (Neon, CockroachDB) Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed.

### 3.2 Removed Removed Removed
- **Removed** → Supabase Storage
- **Removed Removed Removed Removed** → Cloudflare R2 Removed
- **Removed Removed Removed Removed** → Cloudflare D1 Removed (Removed Removed SQL Removed)

### 3.3 Removed Git
- Removed Removed Removed (`.env.local`) Removed Removed `.gitignore` Removed Removed Removed
- Cloudflare Pages Removed Removed Removed Removed push Removed `main`
- Removed Git: `C:\Program Files\Git\cmd\git.exe` (Removed Removed Removed Removed Removed PowerShell)

---

## 🔐 4. Removed Removed Removed (Removed)

### Removed Removed (3 Removed)
```
Removed 1: Removed Removed
  → Removed Removed Supabase Removed Removed Neon Removed CockroachDB Removed Mock
  → Removed Removed Removed Removed Removed Removed Removed

Removed 2: Removed Removed
  → Removed Removed Supabase Auth
  → Removed Removed Removed Removed OTP Removed Removed Resend Removed Removed

Removed 3: Removed Removed OTP
  → 6 Removed Removed 5 Removed
  → 7 Removed Removed Removed
  → Removed 7 Removed: Removed Removed + Removed Removed Removed Removed Removed
  → Removed Removed: Removed Removed 10 Removed 5 Removed Removed Removed Removed
  → Removed Removed (Removed Removed Removed Removed Removed)
```

### Removed Removed Removed Removed
| Removed | Removed |
|-------|---------|
| `src/app/(auth)/login/page.tsx` | Removed Removed Removed (3 Removed) |
| `src/app/api/auth/check-email/route.ts` | Removed Removed Removed Removed Removed Removed Removed |
| `src/app/api/auth/login/route.ts` | Removed Removed Removed Removed + Removed Removed OTP |
| `src/app/api/auth/verify-otp/route.ts` | Removed Removed Removed OTP + Removed Removed |

### Removed OTP Removed
- **Removed Removed:** 5 Removed
- **Removed Removed:** 7 Removed Removed Removed
- **Removed Removed Removed:** Removed Removed Removed Removed Removed
- **Removed Removed:** Removed Removed 10 Removed 5 Removed Removed Removed Removed
- **Removed:** Removed Removed Removed Removed Removed Removed Removed

### Removed Removed (OTP Email)
- Removed Removed Removed gradient Removed
- Removed Removed Removed Removed
- Removed Removed: "Removed 5 Removed Removed"
- Removed Removed: "Removed Removed Removed Removed Removed"
- Removed Removed Removed: `mockOtpCode` Removed Removed (Removed Removed `NODE_ENV !== "production"`)

---

## ♿ 5. Removed Removed Removed (Accessibility)

Removed Removed Removed **WCAG 2.1 AA** Removed:

- `aria-live="polite"` Removed Removed Removed Removed Removed
- `aria-label` Removed Removed Removed Removed
- `inputMode="numeric"` Removed Removed OTP
- `autoComplete="one-time-code"` Removed Removed OTP
- `aria-disabled` + `aria-busy` Removed Removed
- `role="alert"` Removed Removed Removed
- `SkipLink` Removed `LiveRegion` Removed layout Removed
- Removed High Contrast mode Removed (`.wm-theme-contrast`)
- Removed RTL/LTR Removed Removed logical properties

---

## 🎨 6. Removed Removed (Design Tokens)

### Removed Removed
- `src/app/globals.css` — Removed CSS
- `tailwind.config.ts` — Removed Tailwind Removed

### Removed Removed (States)
```css
--success: #16a34a;    --success-fg: #ffffff;
--warning: #d97706;    --warning-fg: #78350f;
--danger:  #dc2626;    --danger-fg:  #ffffff;
--info:    #2563eb;    --info-fg:    #ffffff;
```
Removed Removed Removed Tailwind Removed `text-success`, `bg-warning`, `text-danger-fg` Removed.

---

## 🛠️ 7. Removed Removed (UI Components)

| Removed | Removed | Removed |
|---------|-------|-------|
| `Button` | `src/components/ui/Button.tsx` | Removed Removed Removed loadingRemoved variantsRemoved href |
| `Input` | `src/components/ui/Input.tsx` | Removed Removed Removed labelRemoved hintRemoved error Removed Removed aria |
| `Textarea` | `src/components/ui/Input.tsx` | Removed Removed Removed Removed |
| `Select` | `src/components/ui/Input.tsx` | Removed Removed |
| `Modal` | `src/components/ui/Modal.tsx` | Removed Removed |
| `Badge` | `src/components/ui/Badge.tsx` | Removed |
| `Card` | `src/components/ui/Card.tsx` | Removed |

---

## 📡 8. Removed Removed

| Removed | Removed | Removed |
|--------|----------|---------|
| **Resend** | Removed Removed Removed (OTP) | `RESEND_API_KEY` |
| **LiveKit** | Removed Removed Removed | `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` |
| **Jitsi** | Removed Removed Removed | `NEXT_PUBLIC_JITSI_DOMAIN=meet.jit.si` |
| **Gemini AI** | Removed Removed Removed Removed | `placeholder_gemini_key` |

---

## 💻 9. Removed Removed

```powershell
# Removed Removed Removed
npm run dev

# Removed Removed Removed Removed Removed
npm run build

# Removed Removed Removed GitHub (Removed Cloudflare Pages Removed)
& "C:\Program Files\Git\cmd\git.exe" add -A
& "C:\Program Files\Git\cmd\git.exe" commit -m "feat: Removed Removed"
& "C:\Program Files\Git\cmd\git.exe" push origin main
```

---

## 📋 10. Removed Removed Removed Removed Removed

- [x] Removed Removed Removed (Next.js 14 + TypeScript + Tailwind)
- [x] Removed i18n (Removed/Removed) Removed RTL/LTR Removed
- [x] Removed High Contrast Removed
- [x] Removed Removed UI Removed
- [x] Removed Removed Removed Removed 3 Removed (Email → Password → OTP)
- [x] Removed `otp_codes` Removed CockroachDB
- [x] Removed API: check-emailRemoved loginRemoved verify-otp
- [x] Removed Removed OTP Removed Removed
- [x] Removed Removed Removed Removed Removed
- [x] Removed `mockOtpCode` Removed Removed Removed
- [x] Removed Removed GitHub + Cloudflare Pages Removed Removed
- [x] Removed WCAG 2.1 AA Removed

## 🔜 Removed Removed Removed Removed (Removed Removed)

- [ ] Removed `CLOUDFLARE_API_TOKEN` Removed Removed Removed
- [ ] Removed "Removed Removed Removed" (`/forgot-password`)
- [ ] Removed Removed
- [ ] Removed Removed (Admin Dashboard)
- [ ] Removed Removed Removed 6 Removed Removed Cloudflare D1

---

## 🤖 11. Removed Removed Removed Removed (Agent Custom Rules)

* **Removed Removed Removed Removed (Auto Git Pull):**
  Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed (Antigravity) Removed Removed `git pull` (Removed Removed Removed Git: `C:\Program Files\Git\cmd\git.exe` Removed Removed Removed) Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed Removed.

