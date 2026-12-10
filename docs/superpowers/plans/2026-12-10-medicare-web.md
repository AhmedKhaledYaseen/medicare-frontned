# Medicare Web Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Medicare Web portfolio application (Next.js 16 + TypeScript) covering the complete Patient + Doctor loop against the local ASP.NET Core 8 backend, including one-click demo logins, backend bug fixes, and an idempotent startup demo seeder.

**Architecture:** Next.js App Router acts as a Backend-for-Frontend (BFF): public pages (`/`, `/doctors`, `/doctors/[id]`) render on the server via `backendFetch()`, while authenticated `/patient/*` and `/doctor/*` pages load their shell from `httpOnly` session cookies and fetch/mutate/poll via `/api/bff/[...path]`. `src/proxy.ts` enforces role-based route protection and coordinates a per-process single-flight refresh token rotation flow so concurrent requests never revoke each other's refresh tokens.

**Tech Stack:** Next.js 16 (App Router, Turbopack, `src/`), TypeScript (strict), Tailwind CSS v4, shadcn/ui, `lucide-react`, TanStack Query v5, React Hook Form + Zod, `date-fns`, `qrcode.react`, Vitest + React Testing Library, Playwright; Backend: ASP.NET Core 8, EF Core (SQL Server / InMemory for tests), xUnit.

**Spec:** [`Frontend/docs/superpowers/specs/2026-12-10-medicare-web-design.md`](../specs/2026-12-10-medicare-web-design.md)

## Global Constraints

- **Target runtime & versions:** Node `v24.21.0`, npm `11.19.0`, Next.js `16.x`, `.NET 8 SDK` (`global.json` `8.0.127` with `rollForward: latestMajor`), SQL Server Express or LocalDB locally.
- **API response envelope:** Every backend endpoint wraps responses as `{ isSuccess, message, data, errors, statusCode }` (camelCase, `null` fields omitted; note `POST /api/upload/profile-image` omits `statusCode` on 200, so client code must fall back to HTTP `response.status`).
- **String enums only:** Backend uses `JsonStringEnumConverter` (`Program.cs`). Send and expect string literals (`"Patient"`, `"Doctor"`, `"Confirmed"`, `"Waiting"`, `"InConsultation"`, etc.), ignoring `API_DOCUMENTATION.md` integer notes and ignoring backend Arabic `statusText`-style fields.
- **Clinic-local dates & times:** `TimeSpan` values are `"HH:mm:ss"`. Appointment dates + slot times are clinic-local; never serialize local booking dates through `Date.toISOString()`.
- **Strict token security & rotation:** Browser JS must never read `mc_at` or `mc_rt` (`httpOnly`, `sameSite=lax`, `path=/`, `secure` in production). `/api/auth/refresh-token` rotates strictly with zero grace period — coordinate all refreshes through one single-flight map keyed by refresh token.
- **CSRF & BFF safety:** Non-`GET` requests to `/api/bff/*` require header `x-mc-bff: 1`. Demo credentials live only in `.env.local` server env (`API_BASE_URL`, `DEMO_PATIENT_PHONE`, `DEMO_DOCTOR_PHONE`, `DEMO_PASSWORD`).
- **Rate limits & pagination:** Run local backend with `RateLimiting__AuthPerMinute=100` for dev/E2E. Forward `X-Total-Count`, `X-Page`, `X-Page-Size`, `X-Total-Pages` headers through `/api/bff/*`.
- **Verified C# DTO overrides over `API_DOCUMENTATION.md`:**
  - `GET /api/doctor/qr-code` returns `ApiResponse<string>` (raw QR key string in `data`), not `{ qrCodeKey }`.
  - `GET /api/doctor/{id}/schedules` returns `{ id, doctorId, dayOfWeek, dayName, startTime, endTime, slotDurationMinutes, maxPatients, isActive }`.
  - `PatientProfileDto` / `UpdatePatientProfileDto` have no `emergencyContactName` or `emergencyContactPhone`.
  - `POST /api/patient/favorite/{doctorId}` returns `ApiResponse<boolean>`.
- **Scope exclusions (v1):** No ClinicAdmin/Admin UI, no Community, no Forgot/Reset Password, no Social Login, no Doctor self-registration, no FCM push registration, no Arabic/RTL, no cloud deployment.

## Review Focus

1. **Single-flight refresh under concurrency:** Multiple simultaneous requests arriving with an expiring/expired `mc_at` and identical `mc_rt` must trigger exactly one `POST /api/auth/refresh-token` call and share the rotated tokens without logging the user out — pinned in Task 3 (`refresh.test.ts`).
2. **Clinic-local date/time formatting:** Formatting a `Date` near UTC midnight (e.g., `2026-12-10T23:30:00`) for `?date=` or `POST /api/appointment` must preserve the local `YYYY-MM-DD` calendar day instead of shifting via `toISOString()` — pinned in Task 2 (`dates.test.ts`).
3. **Auth redirect sanitization & role isolation:** `next=` query values like `//evil.com` or `https://evil.com` must fall back to the role home, and a `Patient` navigating to `/doctor/*` (or vice versa) must redirect to their own dashboard — pinned in Task 4 (`proxy.test.ts`) and Task 6 (`login-form.test.tsx`).
4. **Booking `409 Conflict` recovery:** Submitting `POST /api/appointment` when a slot was just taken or overlaps a family member must display the conflict message and immediately invalidate/refetch available slots without losing the user's selected date/notes — pinned in Task 8 (`booking-dialog.test.tsx`).
5. **Upload validation & missing `statusCode` envelope:** Selecting a file `> 3 MB` or non-JPG/PNG must fail client-side before upload, and a `200` `{ isSuccess: true, data: { url } }` upload response missing `statusCode` must unwrap cleanly in `http.ts` — pinned in Task 4 (`http.test.ts`) and Task 9 (`profile-upload.test.tsx`).

---

## File Structure

**Backend (`d:\Projects\Full-stack\Medicare\Backend`, not a git repo):**
- Modify: `Services/Implementations/AppointmentService.cs` (fix `UpdateStatusAsync` pre-mutation `QueueStatus.Waiting` check)
- Modify: `Services/Implementations/DoctorService.cs` (add `ResolveUserAge(User)` fallback to `User.Age`)
- Create: `Data/DemoSeeder.cs` (idempotent startup seeder gated by `Demo:Seed == "true"`)
- Modify: `Program.cs` (call `await DemoSeeder.SeedAsync(app.Services, app.Configuration)`)
- Create: `tests/MedicalApp.Tests/DemoAndBugFixTests.cs` (regression tests + seeder idempotency/top-up tests)

**Frontend (`d:\Projects\Full-stack\Medicare\Frontend\.worktrees\medicare-web`, branch `feat/medicare-web`):**
- Config & Tooling: `package.json`, `next.config.ts`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`, `.env.example`, `.gitignore`
- API & Formatting (`src/lib/`): `api/types.ts`, `api/errors.ts`, `format/dates.ts`, `format/money.ts`, `format/labels.ts`
- Server BFF (`src/lib/server/` & `src/app/api/`): `env.ts`, `backend.ts`, `session.ts`, `refresh.ts`, `src/proxy.ts`, `api/session/{login,register,demo,logout}/route.ts`, `api/bff/[...path]/route.ts`
- Client Core (`src/lib/client/`): `http.ts`, `query-provider.tsx`
- Shared UI (`src/components/`): `ui/*` (shadcn), `layout/{app-shell,nav-bar,notifications-bell}.tsx`, `feedback/{page-states,error-banner}.tsx`
- Feature Modules (`src/features/`): `auth/`, `doctors/`, `booking/`, `appointments/`, `queue/`, `records/`, `reviews/`, `profile/`, `family/`, `favorites/`, `notifications/`, `doctor-dashboard/`, `consultation/`, `uploads/` (each owning `api.ts`, `schemas.ts` where needed, `components/`, and unit/component tests)
- Routes (`src/app/`): `(public)/{layout,page,login/page,register/page,doctors/page,doctors/[id]/page}.tsx`, `patient/{layout,page,appointments/page,appointments/[id]/page,records/page,records/[id]/page,profile/page,family/page,favorites/page,notifications/page}.tsx`, `doctor/{layout,page,queue/page,appointments/page,consultation/[appointmentId]/page,patients/[patientId]/page,profile/page,notifications/page}.tsx`
- E2E & Docs: `e2e/demo-loop.spec.ts`, `README.md`

---

### Task 1: Backend Bug Fixes, Regression Tests & Startup Demo Seeder

> **Machine prerequisite:** Install `.NET 8 SDK` (`8.0.127`+) and `SQL Server Express` or `LocalDB` before running `dotnet test` / `dotnet run`. All edits in this task live under `d:\Projects\Full-stack\Medicare\Backend`.

**Files:**
- Modify: `Backend/Services/Implementations/AppointmentService.cs:783-807`
- Modify: `Backend/Services/Implementations/DoctorService.cs:767-773,1080-1086`
- Create: `Backend/Data/DemoSeeder.cs`
- Modify: `Backend/Program.cs:264`
- Test: `Backend/tests/MedicalApp.Tests/DemoAndBugFixTests.cs`

**Interfaces:**
- Consumes: `ApplicationDbContext`, `User`, `Patient`, `FamilyMember`, `Doctor`, `Clinic`, `ClinicAdmin`, `DoctorClinic`, `DoctorSchedule`, `Appointment`, `MedicalRecord`, `Review`, `CompleteConsultationDto`, `UpdateAppointmentStatusDto`.
- Produces: Fixed `AppointmentService.UpdateStatusAsync`, fixed `DoctorService.ResolveUserAge`, and `DemoSeeder.SeedAsync(IServiceProvider services, IConfiguration configuration)` keyed by `Demo:Seed` (`"true"`) and `Demo:Password`.

- [ ] **Step 1: Write failing regression & seeder tests in `Backend/tests/MedicalApp.Tests/DemoAndBugFixTests.cs`**

Create test methods:
1. `Doctor_can_cancel_waiting_appointment_via_status_endpoint()` — registers patient & approved doctor, seeds schedule, books slot, calls `PUT /api/appointment/{id}/status` with `{ status: "Cancelled" }`, asserts `HttpStatusCode.OK` and `data.status == "Cancelled"`, `data.refundStatus == "Processed"`.
2. `Doctor_cannot_cancel_in_progress_appointment_via_status_endpoint()` — calls `POST /api/appointment/queue/call-next`, then `PUT /api/appointment/{id}/status` with `{ status: "Cancelled" }`, asserts `HttpStatusCode.BadRequest`.
3. `Consultation_and_history_fall_back_to_User_Age_when_DateOfBirth_is_null()` — registers patient with `age: 29` and no `dateOfBirth`, books, calls `call-next`, fetches `GET /api/doctor/consultation/{appointmentId}` and `GET /api/doctor/patients/{patientId}/history`, asserts `age == 29` in both responses.
4. `DemoSeeder_is_idempotent_and_seeds_loop_prerequisites()` — runs `DemoSeeder.SeedAsync` twice with `Demo:Seed = "true"`, `Demo:Password = "DemoPass#123"`, asserts: 1 Clinic, 3 Doctors with 7 active schedules each (`09:00`–`21:00`), 1 demo Patient (`01090000020`) with 1 FamilyMember, 2 past MedicalRecords + 2 Reviews, 3 `Confirmed`/`Waiting` appointments for `DateTime.Today` at `20:00:00`, `20:20:00`, `20:40:00` for the main demo doctor, and zero duplicate rows after second run.

- [ ] **Step 2: Run tests to verify they fail**

Run: `dotnet test d:\Projects\Full-stack\Medicare\Backend\MedicalApp.sln --filter DemoAndBugFixTests`
Expected: FAIL (compile error for missing `DemoSeeder` and 400 / `age == 0` failures once `DemoSeeder` stub exists).

- [ ] **Step 3: Fix `UpdateStatusAsync` in `Backend/Services/Implementations/AppointmentService.cs`**

Capture `var previousQueueStatus = appointment.QueueStatus;` before mutating `appointment.Status` and `appointment.QueueStatus`, then check `if (previousQueueStatus != QueueStatus.Waiting)` inside `if (dto.Status == AppointmentStatus.Cancelled)`.

- [ ] **Step 4: Fix age resolution in `Backend/Services/Implementations/DoctorService.cs`**

Add `private static int ResolveUserAge(User? user)` returning age calculated from `user.DateOfBirth` when `HasValue`, else `user?.Age ?? 0`. Call `ResolveUserAge(patient.User)` in `GetPatientHistoryAsync` (replacing lines 767–772) and `ResolveUserAge(user)` in `BuildConsultationPatient` (replacing lines 1080–1085).

- [ ] **Step 5: Implement `DemoSeeder.SeedAsync` in `Backend/Data/DemoSeeder.cs` and wire in `Backend/Program.cs`**

Implement `public static class DemoSeeder` with `public static async Task SeedAsync(IServiceProvider services, IConfiguration configuration)`:
- Return immediately unless `string.Equals(configuration["Demo:Seed"], "true", StringComparison.OrdinalIgnoreCase)` and `configuration["Demo:Password"]` is at least 8 chars.
- Seed idempotently by `PhoneNumber`:
  - ClinicAdmin `01090000001` (`IsApproved = true`) + Clinic `"Medicare Demo Clinic"` (`Government: "Cairo"`, `Area: "Nasr City"`).
  - 3 approved Doctors (`01090000010` Cardiology `"Dr. Karim Mansour"`, fee `350`; `01090000011` Dermatology `"Dr. Nadia El-Sayed"`, fee `300`; `01090000012` Pediatrics `"Dr. Tarek Hassan"`, fee `250`) linked via `DoctorClinic` (`IsActive = true`), each with 7 `DoctorSchedule` rows (`Sunday..Saturday`, `09:00:00`–`21:00:00`, `SlotDurationMinutes = 20`, `MaxPatients = 36`, `IsActive = true`).
  - Main demo Patient `01090000020` (`"Layla Ahmed"`, `DateOfBirth = new DateTime(1995, 5, 14)`, `BloodType = "O+"`, `Allergies = "Penicillin"`, `ChronicDiseases = "Mild Asthma"`) + 1 `FamilyMember` (`"Youssef Ahmed"`, `RelationType.Child`, `Age = 7`, `Gender.Male`).
  - 2 past `Completed` appointments (`DateTime.Today.AddDays(-14)` and `-7`) between demo patient and main demo doctor, each with a `MedicalRecord` (`Prescription = JsonSerializer.Serialize(List<PrescribedMedicationDto>)`, `Instructions`) and a `Review` (`5` and `4`), updating doctor's `AverageRating` and `TotalReviews`.
  - 3 queue patients (`01090000021..01090000023`); if main demo doctor has 0 non-cancelled appointments on `DateTime.Today`, insert 3 `Confirmed`/`Waiting` appointments for `DateTime.Today` at `20:00:00`, `20:20:00`, `20:40:00` (QueueNumbers 1, 2, 3).
- In `Backend/Program.cs` after the Admin bootstrap block, call `await MedicalApp.API.Data.DemoSeeder.SeedAsync(app.Services, app.Configuration);`.

- [ ] **Step 6: Run full backend test suite**

Run: `dotnet test d:\Projects\Full-stack\Medicare\Backend\MedicalApp.sln`
Expected: PASS (all existing tests + 4 new `DemoAndBugFixTests` pass, 0 failed).

---

### Task 2: Next.js 16 Scaffold, Testing Tooling, API Types & Formatters

> From Task 2 onward, run all commands inside `d:\Projects\Full-stack\Medicare\Frontend\.worktrees\medicare-web`.

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `vitest.config.ts`, `vitest.setup.ts`, `playwright.config.ts`, `.env.example`, `.gitignore`
- Create: `src/lib/api/types.ts`, `src/lib/api/errors.ts`
- Create: `src/lib/format/dates.ts`, `src/lib/format/money.ts`, `src/lib/format/labels.ts`
- Test: `src/lib/format/__tests__/dates.test.ts`, `src/lib/format/__tests__/labels.test.ts`

**Interfaces:**
- Produces:
  - All TypeScript union types (`UserRole`, `Gender`, `AppointmentStatus`, `QueueStatus`, `RefundStatus`, `PaymentMethod`, `PaymentStatus`, `RelationType`, `DayOfWeek`) and DTO interfaces matching `Backend/DTOs/*` (`ApiResponse<T>`, `AuthResponseDto`, `DoctorListItemDto`, `DoctorProfileDto`, `DoctorScheduleDto`, `AvailableSlotDto`, `AppointmentDto`, `LiveQueueTrackerDto`, `PatientProfileDto`, `FamilyMemberDto`, `MedicalRecordDto`, `ConsultationScreenDto`, `CompleteConsultationDto`, `PatientHistoryDto`, `DoctorDashboardDto`, `ReviewDto`, `NotificationDto`, `PaginationMeta`).
  - `ApiError` class (`status: number`, `message: string`, `errors: string[]`).
  - `formatClinicDateParam(date: Date): string` (`yyyy-MM-dd` in local time), `formatSlotTime(hhmmss: string): string`, `formatDisplayDate(iso: string): string`, `formatMoney(amount: number): string`, and label lookup maps (`APPOINTMENT_STATUS_LABELS`, `QUEUE_STATUS_LABELS`, `RELATION_LABELS`, `GENDER_LABELS`, `DAY_LABELS`).

- [ ] **Step 1: Scaffold Next.js 16 + install dependencies and test tooling**

Run:
```powershell
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --turbopack --import-alias "@/*" --yes
npm install @tanstack/react-query react-hook-form @hookform/resolvers zod date-fns lucide-react qrcode.react clsx tailwind-merge
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event @playwright/test
npx shadcn@latest init -d -y
npx shadcn@latest add button card input label badge select textarea dialog alert-dialog tabs avatar skeleton sonner separator sheet dropdown-menu
```
Configure `next.config.ts` (`images.remotePatterns` allowing `http://localhost:5002/**` and configurable `API_BASE_URL` host), `vitest.config.ts` (`jsdom`, `@/*` path alias), `playwright.config.ts` (`baseURL: http://localhost:3000`, `testDir: ./e2e`), `.env.example`, and append `.env.local`, `.superpowers/`, `test-results/`, `playwright-report/` to `.gitignore` (preserving `.worktrees/`).

- [ ] **Step 2: Write failing formatter & timezone-safety tests**

In `src/lib/format/__tests__/dates.test.ts`:
- `test('formatClinicDateParam preserves local calendar date near UTC midnight')`: creates `new Date(2026, 11, 10, 23, 45, 0)` and asserts `formatClinicDateParam(d) === '2026-12-10'`.
- `test('formatSlotTime formats HH:mm:ss to 12-hour clinic display')`: asserts `formatSlotTime('14:20:00') === '2:20 PM'` and `formatSlotTime('09:00:00') === '9:00 AM'`.
In `src/lib/format/__tests__/labels.test.ts`:
- `test('enum label maps cover every backend AppointmentStatus and QueueStatus string')`: asserts all 6 `AppointmentStatus` values and 4 `QueueStatus` values return non-empty English labels.

- [ ] **Step 3: Run tests to verify they fail**

Run: `npx vitest run src/lib/format`
Expected: FAIL with module not found for `../dates` and `../labels`.

- [ ] **Step 4: Implement `src/lib/api/types.ts`, `src/lib/api/errors.ts`, and `src/lib/format/{dates,money,labels}.ts`**

Define exact DTO interfaces matching the verified C# DTOs (including `QrCodeResponse` = `string`, `DoctorScheduleDto` without break times, `PatientProfileDto` without emergency contact fields). Implement `formatClinicDateParam` using `date-fns` `format(date, 'yyyy-MM-dd')`.

- [ ] **Step 5: Run tests to verify they pass, then commit**

Run: `npx vitest run src/lib/format`
Expected: PASS (2 test files pass).
Commit: `git add -A; git commit -m "chore: scaffold Next.js 16 app, API types, and formatters"`

---

### Task 3: Server Auth Core — Env, Backend Fetch, Cookies & Single-Flight Refresh

**Files:**
- Create: `src/lib/server/env.ts`
- Create: `src/lib/server/backend.ts`
- Create: `src/lib/server/session.ts`
- Create: `src/lib/server/refresh.ts`
- Test: `src/lib/server/__tests__/refresh.test.ts`

**Interfaces:**
- Consumes: `ApiResponse<T>`, `AuthResponseDto`, `ApiError` (Task 2).
- Produces:
  - `getServerEnv(): { apiBaseUrl: string; demoPatientPhone?: string; demoDoctorPhone?: string; demoPassword?: string }`
  - `backendFetch<T>(path: string, init?: RequestInit & { token?: string }): Promise<{ ok: boolean; status: number; body: ApiResponse<T> | null; headers: Headers }>`
  - `SessionUser` (`{ userId: number; fullName: string; role: UserRole; profileId: number | null }`)
  - `buildSessionCookieSpecs(auth: AuthResponseDto)` and `clearSessionCookieSpecs()` (for `mc_at`, `mc_rt`, `mc_user`), `readSessionFromCookies(cookieStore)`
  - `isTokenExpiringSoon(jwt: string, withinSeconds?: number): boolean`
  - `refreshWithSingleFlight(refreshToken: string): Promise<AuthResponseDto | null>`

- [ ] **Step 1: Write failing unit tests in `src/lib/server/__tests__/refresh.test.ts`**

Write tests mocking `fetch`:
1. `test('concurrent calls with the same refresh token share a single backend request')`: calls `Promise.all([refreshWithSingleFlight('rt-1'), refreshWithSingleFlight('rt-1'), refreshWithSingleFlight('rt-1')])` with a deferred fetch promise; asserts `fetch` was called exactly 1 time and all 3 resolve to the identical `AuthResponseDto`.
2. `test('subsequent call after first completes issues a new backend call')`: resolves first call, invokes `refreshWithSingleFlight('rt-2')`, asserts `fetch` call count is 2.
3. `test('returns null and cleans up inflight entry when backend returns 401')`: asserts result is `null` and subsequent call is not stuck on a rejected cached promise.
4. `test('isTokenExpiringSoon detects missing, malformed, and <60s exp JWTs')`: creates base64url JWT payloads with `exp` at `now + 30` (`true`) and `now + 600` (`false`).

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/lib/server/__tests__/refresh.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `env.ts`, `backend.ts`, `session.ts`, and `refresh.ts`**

- `env.ts`: validates `API_BASE_URL` (defaults to `http://localhost:5002` in dev if unset, throws if empty string).
- `session.ts`: cookie names `mc_at`, `mc_rt`, `mc_user` (`httpOnly: true`, `sameSite: 'lax'`, `path: '/'`, `secure: process.env.NODE_ENV === 'production'`); decodes JWT `exp` payload safely without external libs.
- `refresh.ts`: module-level `const inflight = new Map<string, Promise<AuthResponseDto | null>>()` keyed by `refreshToken`, `try/finally` deletes the key after completion; calls `POST ${apiBaseUrl}/api/auth/refresh-token` with `{ refreshToken }`.

- [ ] **Step 4: Run tests to verify they pass, then commit**

Run: `npx vitest run src/lib/server`
Expected: PASS.
Commit: `git add src/lib/server; git commit -m "feat: add server session cookies, backend fetch, and single-flight refresh"`

---

### Task 4: Session Handlers, BFF Catch-All Proxy, Route Guard (`src/proxy.ts`) & Client HTTP

**Files:**
- Create: `src/app/api/session/login/route.ts`
- Create: `src/app/api/session/register/route.ts`
- Create: `src/app/api/session/demo/route.ts`
- Create: `src/app/api/session/logout/route.ts`
- Create: `src/app/api/bff/[...path]/route.ts`
- Modify: `src/app/layout.tsx`
- Create: `src/proxy.ts`
- Create: `src/lib/client/http.ts`
- Create: `src/lib/client/query-provider.tsx`
- Test: `src/app/api/bff/__tests__/bff.test.ts`, `src/__tests__/proxy.test.ts`, `src/lib/client/__tests__/http.test.ts`

**Interfaces:**
- Consumes: Task 2 (`ApiError`, `ApiResponse<T>`), Task 3 (`backendFetch`, `session.ts`, `refreshWithSingleFlight`, `isTokenExpiringSoon`).
- Produces:
  - `bffFetch<T>(path: string, init?: RequestInit): Promise<T>` and `bffFetchPaginated<T>(path: string, init?: RequestInit): Promise<{ items: T; pagination: PaginationMeta }>` (sets `x-mc-bff: 1`, unwraps `ApiResponse`, handles 401 redirect to `/login?next=<path>`, handles 429 friendly message).
  - `QueryProvider` React wrapper (`staleTime: 30_000`, `retry: false` on `ApiError` with status `401 | 403 | 404 | 409 | 429`).
  - `evaluateRouteGuard(pathname: string, user: SessionUser | null)` pure helper used by `src/proxy.ts`.

- [ ] **Step 1: Write failing tests for BFF, `proxy.ts`, and `http.ts`**

- `bff.test.ts`:
  - Rejects `POST /api/bff/appointment` with `403` when `x-mc-bff` header is missing.
  - Forwards `GET /api/bff/doctor?page=2` with `Authorization: Bearer <mc_at>` when signed in, or without `Authorization` header for anonymous public `GET` requests (e.g. `available-slots`), and preserves `X-Total-Count`, `X-Page`, `X-Page-Size`, `X-Total-Pages` headers on the response.
  - On backend `401` with `mc_rt` present, calls `refreshWithSingleFlight`, retries once with the new token, and attaches rotated cookies; if refresh returns `null`, clears cookies and returns `401`.
  - Streams `multipart/form-data` uploads without forcing `Content-Type: application/json`.
- `proxy.test.ts`:
  - Redirects unauthenticated `/patient/appointments` to `/login?next=%2Fpatient%2Fappointments`.
  - Redirects `Doctor` on `/patient/records` to `/doctor` and `Patient` on `/doctor/queue` to `/patient`.
  - Allows public `/doctors` with no session.
- `http.test.ts`:
  - Unwraps `{ isSuccess: true, data: { url: '/uploads/x.png' } }` when `statusCode` is absent (falling back to `res.status`).
  - Throws `ApiError` with `status: 429` and `"Too many attempts, wait a minute"` on 429.
  - Extracts `errors[]` on `400`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/app/api/bff src/__tests__/proxy.test.ts src/lib/client`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement session routes, `/api/bff/[...path]`, `src/proxy.ts`, `http.ts`, and `query-provider.tsx`**

- Session routes:
  - `/api/session/login`: forwards to `/api/auth/login`, sets cookies on `200`, returns `{ user }` (no tokens).
  - `/api/session/register`: forwards to `/api/auth/register/patient`, sets cookies on `201`, returns `{ user }`.
  - `/api/session/demo`: validates `{ role: 'Patient' | 'Doctor' }`, reads `DEMO_PATIENT_PHONE` / `DEMO_DOCTOR_PHONE` + `DEMO_PASSWORD` from server env, logs into backend, sets cookies, returns `{ user }`.
  - `/api/session/logout`: calls `/api/auth/logout` with `mc_rt` if present, clears all 3 cookies regardless of backend result.
- `src/proxy.ts`: exports `proxy` (Next.js 16 convention) + `config` matcher covering `/patient/:path*`, `/doctor/:path*`, `/api/bff/:path*`. Refreshes `mc_at` proactively if missing or expiring within 60s and `mc_rt` exists, passing updated token forward via request header `x-mc-refreshed-at` and setting `Set-Cookie` on response.
- `/api/bff/[...path]/route.ts`: checks `x-mc-bff: 1` for non-GET/HEAD; reads token (`x-mc-refreshed-at` or `mc_at`) and attaches `Authorization` header if present (allowing anonymous `GET` requests to public backend endpoints like `available-slots`); forwards raw body + content-type; on backend `401`, refreshes once via `mc_rt` and retries; forwards pagination headers.
- `src/app/layout.tsx`: wraps children in `<QueryProvider>` + `<Toaster />` (Sonner).

- [ ] **Step 4: Run tests to verify they pass, then commit**

Run: `npx vitest run src/app/api/bff src/__tests__/proxy.test.ts src/lib/client`
Expected: PASS.
Commit: `git add src; git commit -m "feat: implement BFF proxy, session handlers, auth guard, and client HTTP"`

---

### Task 5: Shared App Shell, Role Navigation & Notifications

**Files:**
- Create: `src/components/layout/app-shell.tsx`
- Create: `src/components/layout/nav-bar.tsx`
- Create: `src/components/layout/notifications-bell.tsx`
- Create: `src/components/feedback/page-states.tsx` (`LoadingState`, `EmptyState`, `ErrorState`)
- Create: `src/features/notifications/api.ts` (`notificationKeys`, `useNotifications`, `useUnreadCount`, `useMarkNotificationRead`, `useDeleteNotification`)
- Create: `src/features/notifications/components/notifications-list.tsx`
- Create: `src/app/patient/notifications/page.tsx`
- Create: `src/app/doctor/notifications/page.tsx`
- Test: `src/features/notifications/__tests__/notifications.test.tsx`

**Interfaces:**
- Consumes: Task 2 (`NotificationDto`, `NotificationUnreadCountDto`), Task 4 (`bffFetch`, `SessionUser`).
- Produces: `<AppShell user={sessionUser}>` (reused by `patient/layout.tsx` and `doctor/layout.tsx`), `<NavBar user={user} />`, `<NotificationsBell role={role} />`, `<NotificationsList />`, `<LoadingState />`, `<EmptyState />`, `<ErrorState />`.

- [ ] **Step 1: Write failing component tests in `src/features/notifications/__tests__/notifications.test.tsx`**

- `test('NotificationsBell renders unread badge count and links to role notifications page')`: mocks `GET /api/bff/notification/unread-count` returning `{ unreadCount: 3 }`, asserts badge `"3"` and link href `"/patient/notifications"`.
- `test('NotificationsList marks unread item read and deletes notification')`: renders 1 unread + 1 read item, clicks "Mark as read" (`PUT /api/bff/notification/{id}/read`), clicks "Delete" (`DELETE /api/bff/notification/{id}`), verifies calls.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/features/notifications`
Expected: FAIL.

- [ ] **Step 3: Implement layout shell, feedback states, notifications hooks/UI, and role notification pages**

- `useUnreadCount`: `refetchInterval: 30_000`.
- `AppShell`: responsive sidebar/top-nav with role-specific links (Patient: Overview, Find Doctors, Appointments, Records, Family, Favorites, Profile; Doctor: Dashboard, Live Queue, Appointments, Profile), `<NotificationsBell />`, user pill, and Sign Out button (`POST /api/session/logout` → `router.push('/')`).

- [ ] **Step 4: Run tests to verify they pass, then commit**

Run: `npx vitest run src/features/notifications`
Expected: PASS.
Commit: `git add src/components src/features/notifications src/app/patient/notifications src/app/doctor/notifications; git commit -m "feat: add shared app shell, feedback states, and notifications"`

---

### Task 6: Public Landing, Login & Patient Registration

**Files:**
- Create: `src/features/auth/schemas.ts` (`loginSchema`, `registerPatientSchema`, `sanitizeNextPath`)
- Create: `src/features/auth/api.ts` (`useLoginMutation`, `useRegisterPatientMutation`, `useDemoLoginMutation`)
- Create: `src/features/auth/components/demo-login-buttons.tsx`
- Create: `src/features/auth/components/login-form.tsx`
- Create: `src/features/auth/components/register-form.tsx`
- Create: `src/app/(public)/layout.tsx`
- Create: `src/app/(public)/page.tsx`
- Create: `src/app/(public)/login/page.tsx`
- Create: `src/app/(public)/register/page.tsx`
- Test: `src/features/auth/__tests__/auth.test.tsx`

**Interfaces:**
- Consumes: Task 4 (`/api/session/{login,register,demo}`), Task 5 (`NavBar`, `PageStates`).
- Produces: `sanitizeNextPath(raw: string | undefined, role: UserRole): string` (accepts only same-origin paths starting with single `/` matching role prefix or public paths; otherwise defaults to `/patient` or `/doctor`).

- [ ] **Step 1: Write failing unit & component tests in `src/features/auth/__tests__/auth.test.tsx`**

- `test('sanitizeNextPath rejects external or protocol-relative URLs and cross-role paths')`: asserts `//evil.com`, `https://evil.com`, `/doctor/queue` (for `Patient`) fall back to `/patient`.
- `test('registerPatientSchema enforces password >= 8 and matching confirmPassword')`.
- `test('LoginForm shows pending approval banner on 403 and rate-limit copy on 429')`.
- `test('DemoLoginButtons posts to /api/session/demo with Patient or Doctor and navigates to role home')`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/features/auth`
Expected: FAIL.

- [ ] **Step 3: Implement auth schemas, hooks, forms, public layout, landing page, login & register pages**

- Landing `/` (Server Component): fetches `GET /api/doctor/popular` and `GET /api/doctor/specializations` via `backendFetch()` (graceful fallback UI if backend is temporarily offline); renders hero, prominent `"Try as Patient"` / `"Try as Doctor"` demo buttons, specialization chips linking to `/doctors?specialization=...`, and popular doctor cards.

- [ ] **Step 4: Run tests to verify they pass, then commit**

Run: `npx vitest run src/features/auth`
Expected: PASS.
Commit: `git add src/features/auth "src/app/(public)"; git commit -m "feat: add public landing, demo login, login, and patient registration"`

---

### Task 7: Public Doctor Discovery & Doctor Profile with Slot Picker

**Files:**
- Create: `src/features/doctors/api.ts` (`doctorKeys`, `useDoctorsQuery`, `useAvailableSlotsQuery`, `useDoctorReviewsQuery`)
- Create: `src/features/doctors/components/doctor-card.tsx`
- Create: `src/features/doctors/components/doctor-filters.tsx`
- Create: `src/features/doctors/components/doctor-search-results.tsx`
- Create: `src/features/doctors/components/slot-picker.tsx`
- Create: `src/app/(public)/doctors/page.tsx`
- Create: `src/app/(public)/doctors/[id]/page.tsx`
- Test: `src/features/doctors/__tests__/slot-picker.test.tsx`

**Interfaces:**
- Consumes: Task 2 (`DoctorListItemDto`, `DoctorProfileDto`, `DoctorScheduleDto`, `AvailableSlotDto`, `ReviewDto`, `formatClinicDateParam`), Task 3 (`backendFetch`), Task 4 (`bffFetchPaginated`).
- Produces: `<SlotPicker doctorId={number} selectedDate={string} selectedSlot={string | null} onDateChange onSelectSlot />` (reused by Task 8 booking and reschedule!).

- [ ] **Step 1: Write failing component tests in `src/features/doctors/__tests__/slot-picker.test.tsx`**

- `test('renders available and booked slots, disables booked slots, and allows selecting past-hour slots on today with an earlier-today badge')`: mocks `GET /api/bff/doctor/1/available-slots?date=...` (or public fetch) with 1 booked slot (`isAvailable: false`), 1 earlier-today slot (`09:00:00`, `isAvailable: true` when clock mocked at `13:00`), and 1 future slot (`15:00:00`); asserts booked slot button is `disabled`, `09:00:00` is clickable with `"Earlier today"` badge, and clicking `15:00:00` invokes `onSelectSlot('15:00:00')`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/features/doctors`
Expected: FAIL.

- [ ] **Step 3: Implement doctor filters, search results, profile page, reviews, schedules & `<SlotPicker />`**

- `/doctors`: Server Component reads `searchParams` (`specialization`, `search`, `government`, `area`, `gender`, `minFee`, `maxFee`, `minRating`, `page`, `userLat`, `userLng`), performs initial SSR fetch via `backendFetch`, hands filters + URL-synced controls + `"Near me"` geolocation button + pagination controls to client view.
- `/doctors/[id]`: Server Component fetches doctor profile, schedules, and reviews via `backendFetch`; renders bio/credentials/languages/clinic/reviews + `<SlotPicker />` + `"Book Appointment"` CTA (routes to `/login?next=/doctors/[id]` if not logged in as `Patient`, or opens Booking flow in Task 8 if logged in as `Patient`). Also wires Favorite toggle button when `user?.role === 'Patient'`.

- [ ] **Step 4: Run tests to verify they pass, then commit**

Run: `npx vitest run src/features/doctors`
Expected: PASS.
Commit: `git add src/features/doctors "src/app/(public)/doctors"; git commit -m "feat: add doctor search, filters, profile, and 24/7 slot picker"`

---

### Task 8: Patient Booking Flow, Dashboard, Appointments & Live Queue Tracker

**Files:**
- Create: `src/features/booking/api.ts`, `src/features/booking/schemas.ts`, `src/features/booking/components/booking-dialog.tsx`
- Create: `src/features/appointments/api.ts`, `src/features/appointments/components/appointment-card.tsx`, `src/features/appointments/components/cancel-dialog.tsx`, `src/features/appointments/components/reschedule-dialog.tsx`
- Create: `src/features/queue/api.ts`, `src/features/queue/components/live-queue-tracker.tsx`
- Create: `src/features/reviews/api.ts`, `src/features/reviews/schemas.ts`, `src/features/reviews/components/review-form.tsx`
- Create: `src/app/patient/layout.tsx`, `src/app/patient/page.tsx`, `src/app/patient/appointments/page.tsx`, `src/app/patient/appointments/[id]/page.tsx`
- Test: `src/features/booking/__tests__/booking-dialog.test.tsx`, `src/features/queue/__tests__/live-queue-tracker.test.tsx`

**Interfaces:**
- Consumes: Task 5 (`AppShell`, `PageStates`), Task 7 (`SlotPicker`, `doctorKeys`), `FamilyMemberDto[]` (`GET /api/patient/family-members`).
- Produces: `<BookingDialog doctorId doctorName consultationFee initialDate initialTime />` (wired into `/doctors/[id]`), Patient dashboard, Appointments list (`upcoming` | `completed` | `cancelled`), Appointment detail with polled `<LiveQueueTracker />`, Cancel/Reschedule dialogs, and `<ReviewForm />` (shown when `status === 'Completed'`).

- [ ] **Step 1: Write failing tests for booking conflict recovery and queue tracker states**

- `booking-dialog.test.tsx`:
  - `test('submits booking for self or selected family member and redirects to appointment detail')`.
  - `test('on 409 Conflict shows error message, preserves notes, and invalidates available-slots query')`.
- `live-queue-tracker.test.tsx`:
  - `test('renders Waiting state with myQueueNumber, currentServingNumber, patientsAheadOfMe, and estimatedWaitTimeMinutes')`.
  - `test('renders InConsultation state highlighting "It is your turn"')`.
  - `test('renders Completed state without active wait countdown')`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/features/booking src/features/queue`
Expected: FAIL.

- [ ] **Step 3: Implement booking, patient appointments, live queue tracker (`refetchInterval: 10_000`), cancel/reschedule, and review form**

- Wire `<BookingDialog />` trigger onto `/doctors/[id]` when `sessionUser?.role === 'Patient'`.
- `useLiveQueueTracker(id, enabled)`: enables 10s polling only while `status` is `Confirmed` or `InProgress`.

- [ ] **Step 4: Run tests to verify they pass, then commit**

Run: `npx vitest run src/features/booking src/features/queue src/features/appointments src/features/reviews`
Expected: PASS.
Commit: `git add src/features/booking src/features/appointments src/features/queue src/features/reviews src/app/patient src/app/(public)/doctors/[id]; git commit -m "feat: add patient booking, appointments, live queue tracker, and reviews"`

---

### Task 9: Patient Records, Profile, Photo Upload, Family Members & Favorites

**Files:**
- Create: `src/features/uploads/api.ts` (`uploadFileSchema`, `useUploadProfileImageMutation`)
- Create: `src/features/records/api.ts`, `src/features/records/components/record-card.tsx`, `src/features/records/components/record-detail.tsx`
- Create: `src/features/profile/api.ts`, `src/features/profile/schemas.ts`, `src/features/profile/components/patient-profile-form.tsx`
- Create: `src/features/family/api.ts`, `src/features/family/schemas.ts`, `src/features/family/components/family-manager.tsx`
- Create: `src/features/favorites/api.ts`, `src/features/favorites/components/favorites-grid.tsx`
- Create: `src/app/patient/records/page.tsx`, `src/app/patient/records/[id]/page.tsx`, `src/app/patient/profile/page.tsx`, `src/app/patient/family/page.tsx`, `src/app/patient/favorites/page.tsx`
- Test: `src/features/uploads/__tests__/profile-upload.test.tsx`, `src/features/family/__tests__/family-manager.test.tsx`

**Interfaces:**
- Consumes: Task 4 (`bffFetch`), Task 5 (`AppShell`, `PageStates`), Task 7 (`DoctorCard`).
- Produces: `useUploadProfileImageMutation` (`POST /api/bff/upload/profile-image`, `FormData` field `"file"`, client validation: `image/jpeg` or `image/png`, `size <= 3 * 1024 * 1024`) — reused by Doctor profile in Task 11!

- [ ] **Step 1: Write failing tests for upload validation and family member CRUD**

- `profile-upload.test.tsx`:
  - `test('rejects files larger than 3MB and non-jpg/png mime types before calling fetch')`.
  - `test('uploads valid png via FormData field "file" and returns uploaded url')`.
- `family-manager.test.tsx`:
  - `test('renders existing family members, adds a new member, and deletes a member')`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/features/uploads src/features/family`
Expected: FAIL.

- [ ] **Step 3: Implement records list/detail, patient profile form, photo uploader, family manager, and favorites grid**

- `/patient/records`: uses `profileId` from `SessionUser` to call `GET /api/bff/medicalrecord/patient/${profileId}` (shows graceful error if `profileId == null`).
- `/patient/records/[id]`: renders diagnosis, `medications[]` table (name, category, dosage, duration), instructions, and optional SOAP/vitals if populated.
- `/patient/profile`: edits `fullName`, `phoneNumber`, `email`, `gender`, `age`, `dateOfBirth`, `address`, `bloodType`, `allergies`, `chronicDiseases`, `profileImageUrl` (no emergency contact fields).

- [ ] **Step 4: Run tests to verify they pass, then commit**

Run: `npx vitest run src/features/uploads src/features/family src/features/records src/features/profile src/features/favorites`
Expected: PASS.
Commit: `git add src/features/uploads src/features/records src/features/profile src/features/family src/features/favorites src/app/patient; git commit -m "feat: add patient medical records, profile upload, family members, and favorites"`

---

### Task 10: Doctor Dashboard, Live Queue & Appointments

**Files:**
- Create: `src/features/doctor-dashboard/api.ts` (`doctorDashKeys`, `useDoctorDashboard`, `useDoctorLiveQueue`, `useCallNextMutation`, `useUpdateAppointmentStatusMutation`, `useDoctorAppointments`)
- Create: `src/features/doctor-dashboard/components/dashboard-stats.tsx`
- Create: `src/features/doctor-dashboard/components/live-queue-board.tsx`
- Create: `src/features/doctor-dashboard/components/doctor-appointments-table.tsx`
- Create: `src/app/doctor/layout.tsx`, `src/app/doctor/page.tsx`, `src/app/doctor/queue/page.tsx`, `src/app/doctor/appointments/page.tsx`
- Test: `src/features/doctor-dashboard/__tests__/live-queue-board.test.tsx`

**Interfaces:**
- Consumes: Task 4 (`bffFetch`), Task 5 (`AppShell`, `PageStates`), Task 2 (`DoctorDashboardDto`, `AppointmentDto`, `AppointmentStatus`, `QueueStatus`).
- Produces: Doctor shell, today's KPI dashboard, polled live queue board (`refetchInterval: 10_000`), and date/status-filtered appointments list.

- [ ] **Step 1: Write failing tests in `src/features/doctor-dashboard/__tests__/live-queue-board.test.tsx`**

- `test('prompts confirmation before calling next when a patient is currently InConsultation')`: mocks queue with one `InConsultation` row and one `Waiting` row; clicks `"Call Next Patient"`, verifies confirmation dialog warns that the active consultation will be marked completed, confirms, verifies `POST /api/bff/appointment/queue/call-next`.
- `test('calls Call Next immediately when no patient is InConsultation')`.
- `test('allows marking a Waiting appointment NoShow or Cancelled via PUT /api/bff/appointment/{id}/status')`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/features/doctor-dashboard`
Expected: FAIL.

- [ ] **Step 3: Implement doctor layout, dashboard, live queue board, and appointments page**

- `InConsultation` card includes a primary `"Open Consultation"` link to `/doctor/consultation/${appointment.id}` and patient history link to `/doctor/patients/${appointment.patientId}` (when `patientId != null`).

- [ ] **Step 4: Run tests to verify they pass, then commit**

Run: `npx vitest run src/features/doctor-dashboard`
Expected: PASS.
Commit: `git add src/features/doctor-dashboard src/app/doctor; git commit -m "feat: add doctor dashboard, live queue board, and appointments list"`

---

### Task 11: Doctor Consultation Screen, Patient History & Profile with QR Code

**Files:**
- Create: `src/features/consultation/api.ts` (`useConsultationScreen`, `useCompleteConsultationMutation`, `usePatientHistory`)
- Create: `src/features/consultation/schemas.ts` (`completeConsultationSchema`: `diagnosis` 1..500, `medications[]` with non-empty fields, `instructions` <= 1000)
- Create: `src/features/consultation/components/consultation-workspace.tsx`
- Create: `src/features/consultation/components/medications-editor.tsx`
- Create: `src/features/consultation/components/patient-history-view.tsx`
- Create: `src/features/profile/components/doctor-profile-form.tsx` (uses `useUploadProfileImageMutation` + `GET /api/bff/doctor/qr-code` rendered with `QRCodeSVG`)
- Create: `src/app/doctor/consultation/[appointmentId]/page.tsx`, `src/app/doctor/patients/[patientId]/page.tsx`, `src/app/doctor/profile/page.tsx`
- Test: `src/features/consultation/__tests__/medications-editor.test.tsx`, `src/features/profile/__tests__/doctor-profile.test.tsx`

**Interfaces:**
- Consumes: Task 9 (`useUploadProfileImageMutation`), Task 10 (`doctorDashKeys`, `AppShell`).
- Produces: Complete consultation screen (`GET /api/doctor/consultation/{id}`, `POST /api/doctor/consultation/{id}/complete`), patient history page, and doctor profile + QR code view.

- [ ] **Step 1: Write failing component tests**

- `medications-editor.test.tsx`:
  - `test('adds and removes medication rows and validates diagnosis max 500 chars and instructions max 1000 chars')`.
  - `test('submits CompleteConsultationDto and navigates back to /doctor/queue')`.
- `doctor-profile.test.tsx`:
  - `test('renders QR code SVG from raw string ApiResponse<string> data returned by /api/bff/doctor/qr-code')`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/features/consultation src/features/profile`
Expected: FAIL.

- [ ] **Step 3: Implement consultation workspace, dynamic medications editor, patient history, and doctor profile + QR code**

- Ensure `GET /api/bff/doctor/qr-code` types `data` as `string` (matching `DoctorService.GetDoctorQrCodeAsync`) and passes it to `<QRCodeSVG value={qrKey} />`.

- [ ] **Step 4: Run tests to verify they pass, then commit**

Run: `npx vitest run src/features/consultation src/features/profile`
Expected: PASS.
Commit: `git add src/features/consultation src/features/profile src/app/doctor; git commit -m "feat: add doctor consultation workspace, patient history, and profile QR"`

---

### Task 12: Playwright E2E Demo Loop & Portfolio README

**Files:**
- Create: `e2e/demo-loop.spec.ts`
- Modify: `README.md`

**Interfaces:**
- Consumes: Local `.NET 8` backend running with `Demo__Seed=true`, `Demo__Password`, `RateLimiting__AuthPerMinute=100` on `http://localhost:5002`, and Next.js frontend running on `http://localhost:3000` with matching `.env.local`.
- Produces: Verified end-to-end Playwright test covering the portfolio hero story + complete `README.md`.

- [ ] **Step 1: Write `e2e/demo-loop.spec.ts`**

Automate the full portfolio story against the running seeded backend:
1. Open `/` → click `"Try as Patient"` → verify redirect to `/patient`.
2. Navigate to `/doctors` → open main demo doctor `"Dr. Karim Mansour"` → select today's earliest available daytime slot (e.g. `10:00:00`) → enter notes `"E2E checkup"` → submit booking → verify redirect to `/patient/appointments/[id]` showing `Waiting` queue status.
3. Sign out → open `/` → click `"Try as Doctor"` → go to `/doctor/queue` → click `"Call Next Patient"` → verify `"Layla Ahmed"` moves to `InConsultation` → click `"Open Consultation"` → fill diagnosis `"Acute seasonal bronchitis"`, add 1 medication (`"Azithromycin"`, `"Antibiotic"`, `"500mg daily"`, `"5 days"`), fill instructions `"Hydrate and rest"` → submit `"Complete Consultation"` → verify redirect to `/doctor/queue`.
4. Sign out → click `"Try as Patient"` → go to `/patient/records` → verify `"Acute seasonal bronchitis"` appears and opening it shows `"Azithromycin"`.

- [ ] **Step 2: Run full unit/component suite, production build, and Playwright E2E**

Run:
1. `npx vitest run` — Expected: all unit/component tests PASS.
2. `npm run build` — Expected: Next.js production build succeeds with 0 TypeScript or build errors.
3. With Backend (`Demo__Seed=true`, `RateLimiting__AuthPerMinute=100`) and `npm run start` running: `npx playwright test` — Expected: `demo-loop.spec.ts` PASS.

- [ ] **Step 3: Write `README.md` and commit**

Document project overview, architecture (Next.js BFF + ASP.NET Core 8), tech stack, screenshots section placeholder, exact local setup steps for both Backend (`.NET 8 SDK`, SQL Server, env vars, `Demo__Seed=true`) and Frontend (`.env.local`, `npm run dev`), demo account roles, and test commands (`dotnet test`, `npx vitest run`, `npx playwright test`).
Commit: `git add e2e README.md; git commit -m "test: add Playwright E2E demo loop and portfolio README"`
