# Complete Security Remediations & Architectural Redesign Plan

This document outlines the production-grade architectural redesign and comprehensive remediation of the 14 reported security and architectural issues in **Way Makers 1.0**. Every modification preserves 100% of existing working features while elevating security, data consistency, and reliability to enterprise standards.

---

## User Review Required

> [!IMPORTANT]
> **Zero Breaking Changes:** All security controls will be applied transparently to existing endpoints. Existing frontend flows and database schemas remain fully compatible.
> **Cloudflare Pages Compatibility:** All refactored backend code will strictly adhere to Next.js Edge / Node.js compatibility rules (`nodejs_compat`), ensuring smooth deployment on Cloudflare Edge without TCP or bundling failures.

---

## Proposed Changes

### 1. Security & Validation Layer (`src/lib`)

#### [MODIFY] [auth-utils.ts](file:///D:/way-makers-fixed/src/lib/auth-utils.ts)
- **Production-Grade Email Validation:** Implement `validateAndNormalizeEmail(email)` applying RFC 5322 strict syntax checking, length bounds (max 254 chars), case normalization (`.trim().toLowerCase()`), and stripping dangerous/control characters.
- **Team Lead Authorization Helpers:** Add robust helpers to verify if a user is assigned to a task or if a team lead has authorization over a target user/team.

#### [MODIFY] [rate-limit.ts](file:///D:/way-makers-fixed/src/lib/rate-limit.ts)
- **Trusted Client IP Extraction (Issue 9):** Update `getClientIp` to strictly prioritize Cloudflare's un-spoofable `cf-connecting-ip` header, followed by `x-real-ip` and right-most trusted `x-forwarded-for`.
- **Configurable Distributed Architecture (Issue 8):** Add support for database-backed / configurable rate limiting with automatic clean in-memory fallback.

#### [NEW] [error-handler.ts](file:///D:/way-makers-fixed/src/lib/utils/error-handler.ts)
- **Centralized Safe Error Handling (Issue 14):** Implement `handleApiError(error, fallbackMessage)` and `apiResponse` utility. Log detailed stack traces and SQL errors internally while returning sanitized, generic JSON messages to clients.

---

### 2. Core Backend Services (`src/lib/services` & `src/lib`)

#### [NEW] [reward-service.ts](file:///D:/way-makers-fixed/src/lib/services/reward-service.ts)
- **Centralized Reward Processing (Issue 7):** Create a single responsible service for awarding Coins and XP.
- **Idempotency & Double Reward Prevention:** Enforce unique transaction checks via `source_type` and `source_id` before executing any payout.
- **Reward Bounds Validation (Issue 11):** Strictly reject negative values, non-integers, non-numeric types, and overflow values (> 50,000 Coins or > 100,000 XP).
- **Single Ledger Execution:** Eliminate duplicate manual ledger inserts across routes; execute RPC and sync profile balances in one orchestrated workflow.

#### [NEW] [task-service.ts](file:///D:/way-makers-fixed/src/lib/services/task-service.ts)
- **Remove Internal HTTP `fetch()` (Issue 12):** Extract task status update logic (`status -> submitted`, `status -> accepted`) into direct server-side database functions.
- **Submission Authorization:** Enforce strict checks that a submitter is assigned to the task and that the task is active before accepting work.

#### [MODIFY] [db-sync.ts](file:///D:/way-makers-fixed/src/lib/db-sync.ts)
- **Remove `eval(require())` (Issue 6):** Replace unsafe `eval('require(...)')` with standard modern dynamic imports compatible with bundlers and Cloudflare Edge.
- **Resilient Synchronization Architecture (Issue 5):** Upgrade synchronization to include automatic retry strategy with exponential backoff, error isolation, idempotency, and audit logging to prevent partial writes or inconsistent balances across Supabase, Neon, and CockroachDB.

---

### 3. API Routes (`src/app/api`)

#### [MODIFY] [progress/route.ts](file:///D:/way-makers-fixed/src/app/api/marketplace/progress/route.ts)
- **Prevent Progress Forgery (Issue 1):** Remove client-controlled `completed` flag trust. Calculate course completion server-side by verifying `lessonsCompleted >= course.total_lessons`.
- **Verify Course Ownership (Issue 2):** Check `course_purchases` for an active, valid purchase before accepting any progress update.
- **Integrate RewardService:** Use the centralized `RewardService` instead of manual RPC/ledger calls.

#### [MODIFY] [submissions/route.ts](file:///D:/way-makers-fixed/src/app/api/tasks/submissions/route.ts)
- **Secure Task Submission (Issue 3):** Verify task existence, active status, assignment validity, and deadline rules before recording submissions.
- **Team Isolation (Issue 4):** Enforce strict RBAC where `team_lead` can only view, review, accept, or reject submissions for members of their own team.
- **Direct Service Calling (Issue 12):** Replace internal `fetch('/api/tasks')` with direct `TaskService.updateTaskStatus()` calls.

#### [MODIFY] [upload/route.ts](file:///D:/way-makers-fixed/src/app/api/tasks/upload/route.ts)
- **Secure Upload API (Issue 10):** Add strict session authentication, task existence verification, assignment checking, and status validation before generating R2 pre-signed URLs.

#### [MODIFY] [coins/route.ts](file:///D:/way-makers-fixed/src/app/api/coins/route.ts) & [tasks/route.ts](file:///D:/way-makers-fixed/src/app/api/tasks/route.ts)
- **Refactor Rewards & Error Handling:** Connect to `RewardService` and `handleApiError` to eliminate double ledger insertions and prevent error leakage.

#### [MODIFY] [register/route.ts](file:///D:/way-makers-fixed/src/app/api/auth/register/route.ts), [login/route.ts](file:///D:/way-makers-fixed/src/app/api/auth/login/route.ts), [check-email/route.ts](file:///D:/way-makers-fixed/src/app/api/auth/check-email/route.ts)
- **Apply Email Validation (Issue 13):** Enforce `validateAndNormalizeEmail()` across all authentication endpoints.

#### [MODIFY] [store.test.ts](file:///D:/way-makers-fixed/src/tests/unit/store.test.ts)
- Fix the existing unit test assertion (`expect(teams.length).toBe(16)`) to match updated mock data.

#### [NEW] [security-architecture.test.ts](file:///D:/way-makers-fixed/src/tests/unit/security-architecture.test.ts)
- Add comprehensive automated unit/integration tests covering all new security validations.

---

## Verification Plan

### Automated Tests
1. Run `npx vitest run` to verify that all unit tests pass with 100% success.
2. Verify zero compilation errors by running `npm run build`.

### Manual / Production Verification
1. Verify Cloudflare Pages deployment completion via API after git push.
2. Test end-to-end user flows on the live platform link (`https://way-makers.pages.dev`).
