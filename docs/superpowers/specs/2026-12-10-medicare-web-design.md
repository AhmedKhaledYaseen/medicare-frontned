# Medicare Web — Frontend Design

Date: 2026-12-10 · Status: draft for approval · Repo: `Frontend/` (medicare-frontned)

## 1. Intent
A web frontend for the existing Medicare ASP.NET Core 8 API, built as a **portfolio piece**. The audience is recruiters and interviewers who will spend 2–5 minutes clicking through it. Success = a visitor can, without registering, experience one complete medical story end to end: a patient finds a doctor, books, watches the live queue, the doctor runs the queue and completes the consultation, and the patient sees the resulting medical record.

## 2. Goals, non-goals, anti-goals
**Goals**
- Patient + Doctor loop works end to end against the real backend.
- One-click demo login ("Try as Patient" / "Try as Doctor") with seeded data, so nobody has to register.
- Clean, credible clinical UI, responsive (desktop first, usable on mobile widths).
- Code a reviewer would respect: typed API layer, consistent data fetching, tests on the critical paths.

**Non-goals (v1)**
- ClinicAdmin screens (doctors, schedules, walk-ins, payments) and Admin screens (approvals).
- Community posts/comments.
- Forgot/reset password (needs a Telegram bot linked to the phone).
- Social login (backend returns 501).
- Doctor self-registration with license upload (may be added after v1).
- Push notifications via Firebase (the in-app notification list is in scope; FCM tokens are not).
- Arabic / RTL UI.
- Deployment/hosting (planned separately after v1 works locally).

**Anti-goals** (failure even if it "works")
- A demo that needs the visitor to register or read instructions first.
- Empty screens in the demo (no records, no reviews, no slots).
- Access/refresh tokens readable by browser JavaScript.
- Random logouts caused by token refresh races.

## 3. Constraints (facts from the backend and this machine)
- Backend: ASP.NET Core 8 + EF Core + SQL Server, base URL `http://localhost:5002` (launchSettings `http` profile). Swagger at `/` in Development.
- This PC currently has **no .NET SDK, no SQL Server, no Docker**. Node v24.21.0 / npm 11.19.0 are installed. Decision: install .NET 8 SDK (global.json pins 8.0.127, rollForward latestMajor) and SQL Server Express (or LocalDB) and run the backend locally.
- Every response is wrapped: `{ isSuccess, message, data, errors, statusCode }` (camelCase, nulls omitted).
- **Enums are serialized as strings** in responses (`JsonStringEnumConverter` in Program.cs), e.g. `"role": "Doctor"`, `"status": "Confirmed"`. API_DOCUMENTATION.md says integers — that is wrong for responses. Requests accept either; the frontend sends strings.
- `TimeSpan` fields are `"HH:mm:ss"` strings; dates are ISO strings. Appointment date + start time are clinic-local; never convert them through `Date.toISOString()`.
- Auth: JWT access token (60 min) + refresh token (30 days). Refresh **rotates strictly**: the old refresh token is revoked immediately, no grace period (AuthService.RefreshTokenAsync). Two concurrent refreshes with the same token → the second fails.
- Rate limits per client IP: `/api/auth/*` (including refresh-token) 5/min, uploads 5/min, global 300/min. Login locks for 15 min after 5 wrong passwords. For local dev and E2E, run the backend with `RateLimiting__AuthPerMinute=100`.
- Pagination on list endpoints: query `page`, `pageSize` (default 50, max 100); totals in headers `X-Total-Count`, `X-Page`, `X-Page-Size`, `X-Total-Pages`.
- Doctor/Clinic registration returns `pendingApproval: true` and no tokens; login returns 403 until an Admin approves (only relevant if doctor sign-up is added later).
- Doctor schedules can only be created by a ClinicAdmin, and booking requires an active schedule for that weekday → demo data must be seeded in the backend.
- Queue mechanics (AppointmentService): patient booking → `status: Confirmed`, `queueStatus: Waiting`, `queueNumber = count of that doctor's non-cancelled appointments that day + 1`. `POST /api/appointment/queue/call-next` marks the current `InConsultation` appointment Completed and moves the next Waiting+Confirmed one (ordered by `StartTime` ascending) to `InProgress/InConsultation`. `POST /api/doctor/consultation/{appointmentId}/complete` creates the MedicalRecord. No real-time channel exists (no SignalR).
- Same-day slots (`DoctorService.GetAvailableSlotsAsync`): returns all schedule slots for the requested date that are not booked, without filtering out past times of day.
- Known backend bugs (to be fixed, see section 7): `PUT /api/appointment/{id}/status` with `status: "Cancelled"` always returns 400 (`UpdateStatusAsync` sets `QueueStatus = Refunded` before checking `QueueStatus == Waiting`); `DoctorService` computes `PatientHistoryDto.Age` and `ConsultationPatientDto.Age` from `User.DateOfBirth` only, ignoring `User.Age` (so newly registered patients without `DateOfBirth` show `age: 0`).
- Patient medical records: `GET /api/medicalrecord/patient/{patientId}` where patientId = `profileId` from the auth response.
- Profile images are returned as absolute URLs on the backend host (`/uploads/profiles/...`); `next/image` needs a remotePattern for the API host.

## 4. Approaches considered
1. **React SPA (Vite + React Router + TanStack Query)** — simplest fit for a JWT-in-JSON API, no backend changes; tokens live in the browser; no server rendering.
2. **Next.js (App Router) with a server-side proxy (BFF)** — tokens in httpOnly cookies, server-rendered public pages, stronger security story; ~30–40% more work, two auth hops, a second server.
3. Angular — dropped; nothing in the project favors it.

**Chosen by the user: 2 — Next.js + TypeScript with a BFF.**

## 5. Architecture (decided)
**Stack:** Next.js 16 (App Router, Turbopack, `src/` dir), TypeScript strict, Tailwind CSS v4 + shadcn/ui, lucide-react icons, TanStack Query v5 (client data), React Hook Form + Zod (forms), date-fns (dates), Vitest + React Testing Library (unit/component), Playwright (E2E). Package manager: npm.

**Request flow**
- Browser never talks to the .NET API and never sees tokens.
- **Public server pages** (landing, doctor search, doctor profile) fetch on the server with `backendFetch()` (no token) for fast, indexable pages.
- **Authenticated pages** render their shell on the server (session read from cookies) and load data in the browser with TanStack Query through the BFF route `/api/bff/[...path]`, which forwards to `${API_BASE_URL}/api/${path}` with `Authorization: Bearer <access token from cookie>`. This one pattern covers reads, mutations, polling, and multipart uploads. Pagination headers are passed through.
- **Session route handlers**: `POST /api/session/login`, `/api/session/register` (patient), `/api/session/demo` (body `{ role: "Patient" | "Doctor" }`, credentials read from server env only), `/api/session/logout` (calls backend logout with the refresh token, then clears cookies).

**Cookies** (all `httpOnly`, `sameSite=lax`, `path=/`, `secure` in production)
- `mc_at` access token, expires at `tokenExpiration`.
- `mc_rt` refresh token, expires at `refreshTokenExpiration`.
- `mc_user` JSON `{ userId, fullName, role, profileId }` — read on the server and passed to client components via layout props.

**Refresh (single-flight)**
- `src/proxy.ts` (Next 16's replacement for middleware.ts; Node runtime): on page and BFF requests, if `mc_at` is missing or expires within 60 s and `mc_rt` exists, refresh once, set the new cookies on the response, and make the new access token visible to the downstream handler.
- Refresh goes through one module-level single-flight map keyed by refresh token, so concurrent requests share one backend refresh call.
- BFF safety net: on backend 401, refresh (same single-flight) and retry once. If refresh fails → clear cookies, return 401; the client redirects to `/login?next=<path>`.
- Known limit: single-flight is per server process (fine locally; revisit at deployment).

**Route protection (in proxy.ts)**: `/patient/*` requires role Patient, `/doctor/*` requires role Doctor. Not signed in → `/login?next=…`. Wrong role → the user's own home.

**CSRF**: sameSite=lax cookies, plus the BFF rejects non-GET requests that lack the header `x-mc-bff: 1` (set by the client fetch helper).

**Errors**: one `ApiError { status, message, errors[] }` type. Forms show `errors[]` next to fields or as a list; other failures show the backend `message` in a toast. 429 shows "Too many attempts, wait a minute".

**Enums & labels**: string-literal union types mirror backend enums (`UserRole`, `Gender`, `AppointmentStatus`, `QueueStatus`, `RefundStatus`, `PaymentMethod`, `PaymentStatus`, `RelationType`, `DayOfWeek`). UI labels come from a frontend label map; backend `statusText`-style fields are ignored.

**Live updates**: polling with TanStack Query `refetchInterval: 10_000` on the patient queue tracker, the doctor live queue, and the notifications unread count (30 s for unread count). Polling pauses when the tab is hidden (TanStack default).

**Folder structure (feature-based)**
```
src/
  app/
    (public)/            page.tsx (landing), login/, register/, doctors/, doctors/[id]/
    patient/             layout.tsx, page.tsx, appointments/, appointments/[id]/, records/, records/[id]/,
                         profile/, family/, favorites/, notifications/
    doctor/              layout.tsx, page.tsx, queue/, appointments/, consultation/[appointmentId]/,
                         patients/[patientId]/, profile/, notifications/
    api/session/{login,register,demo,logout}/route.ts
    api/bff/[...path]/route.ts
  proxy.ts
  lib/
    server/   env.ts, backend.ts (backendFetch), session.ts (cookies), refresh.ts (single-flight)
    client/   http.ts (fetch to /api/bff, unwraps ApiResponse, throws ApiError), query-provider.tsx
    api/      types.ts (DTOs + enum unions), errors.ts
    format/   dates.ts, money.ts, labels.ts
  features/<feature>/   api.ts (query keys + hooks), schemas.ts (Zod), components/
     features: auth, doctors, booking, appointments, queue, records, reviews, profile, family,
               favorites, notifications, doctor-dashboard, consultation, uploads
  components/ ui/ (shadcn), layout/ (app shell, nav, notifications bell)
```

**Environment (`.env.local`, server-only)**: `API_BASE_URL=http://localhost:5002`, `DEMO_PATIENT_PHONE`, `DEMO_DOCTOR_PHONE`, `DEMO_PASSWORD`.

## 6. Screens and the endpoints they use
**Public**
- Landing `/` — hero, "Try as Patient" / "Try as Doctor" buttons (`/api/session/demo`), popular doctors (`GET /api/doctor/popular`), specializations (`GET /api/doctor/specializations`).
- Login `/login` (`POST /api/auth/login`), shows a clear message on 403 (pending approval) and 429 (lockout/rate limit).
- Register `/register` — patient only (`POST /api/auth/register/patient`: name, phone, age, password ≥ 8, confirmPassword; optional email, gender), auto sign-in on success.
- Doctor search `/doctors` — filters in the URL query string: specialization, search, government, area, gender, minFee, maxFee, minRating; paginated (`GET /api/doctor`). Optional "near me" via browser geolocation (`userLat/userLng`).
- Doctor profile `/doctors/[id]` — profile (`GET /api/doctor/{id}`), reviews (`GET /api/review/doctor/{id}`), weekly schedule (`GET /api/doctor/{id}/schedules`), slot picker for a chosen date (`GET /api/doctor/{id}/available-slots?date=`). "Book" requires a patient session (otherwise → login with `next`).

**Patient** (`/patient/*`)
- Dashboard — next upcoming appointment with queue snapshot, quick links (`GET /api/appointment/patient?filter=upcoming`).
- Booking (dialog/flow from doctor profile) — choose self or family member, date, slot, notes → `POST /api/appointment`. Handle 409 (slot taken / same-person overlap) by refreshing slots.
- Appointments `/patient/appointments` — tabs upcoming / completed / cancelled (`?filter=`).
- Appointment detail `/patient/appointments/[id]` — `GET /api/appointment/{id}`; live queue tracker (`GET /api/appointment/queue/tracker/{id}`, polled) showing my number, now serving, patients ahead, estimated wait; cancel with reason (`PUT …/cancel`); reschedule (`PUT …/reschedule` with slot picker); leave a review when Completed (`POST /api/review`, rating 1–5, comment ≤ 1000).
- Medical records `/patient/records` and `/patient/records/[id]` (`GET /api/medicalrecord/patient/{profileId}`, `GET /api/medicalrecord/{id}`) — diagnosis, medications, instructions, vitals.
- Profile `/patient/profile` (`GET/PUT /api/patient/profile`, photo via `POST /api/upload/profile-image`).
- Family `/patient/family` (`GET/POST/DELETE /api/patient/family-members`).
- Favorites `/patient/favorites` (`GET /api/patient/favorites`; toggle `POST /api/patient/favorite/{doctorId}` also on doctor cards).
- Notifications (`GET /api/notification`, `GET …/unread-count`, `PUT …/{id}/read`, `DELETE …/{id}`) — bell in the app shell + list page.

**Doctor** (`/doctor/*`)
- Dashboard (`GET /api/doctor/dashboard`) — today's totals, waiting / with doctor / completed, earnings.
- Live queue `/doctor/queue` (`GET /api/doctor/live-queue`, polled) — "Call next" (`POST /api/appointment/queue/call-next`), mark No-show / Cancelled (`PUT /api/appointment/{id}/status`), "Open consultation" for the InConsultation patient. Show a confirm step on "Call next" because it auto-completes the current patient.
- Appointments `/doctor/appointments` — by date and status (`GET /api/appointment/doctor?date=&status=`).
- Consultation `/doctor/consultation/[appointmentId]` (`GET /api/doctor/consultation/{id}`) — patient card (age, blood type, allergies, chronic conditions), previous visits/diagnoses/prescriptions; form: diagnosis (required, ≤ 500), medications list (name, category, dosage, duration; add/remove rows), instructions (≤ 1000) → `POST /api/doctor/consultation/{id}/complete`, then back to the queue.
- Patient history `/doctor/patients/[patientId]` (`GET /api/doctor/patients/{patientId}/history`).
- Profile `/doctor/profile` (`GET/PUT /api/doctor/profile`, photo upload, QR code from `GET /api/doctor/qr-code` rendered as a QR image).
- Notifications — same as patient.

## 7. Backend work required (in `Backend/`, not a git repo)
- **Local setup**: install .NET 8 SDK and SQL Server Express/LocalDB; set secrets via `dotnet user-secrets` or env vars (`ConnectionStrings__DefaultConnection`, `JwtSettings__SecretKey` ≥ 32 bytes, `RateLimiting__AuthPerMinute=100`); `dotnet run --launch-profile http`; migrations apply at startup. Firebase and Telegram stay unconfigured (backend tolerates a missing Firebase credential file).
- **Demo seeder**: a new idempotent startup seeder, enabled only when `Demo__Seed=true`, password from `Demo__Password`. It creates (if missing, keyed by phone numbers): 1 clinic + its ClinicAdmin user; 3 approved doctors in different specializations linked to the clinic (DoctorClinic) with active schedules on all 7 weekdays (09:00–21:00, 20-min slots) so slots always exist; 1 demo patient (with `DateOfBirth` populated) and 1 family member; for the demo patient + main demo doctor, 2 past Completed appointments each with a MedicalRecord (diagnosis + medications) and a Review; and 2–3 other patients with Confirmed appointments for today at late slots (`20:00`, `20:20`, `20:40`) with the main demo doctor so the doctor's queue isn't empty while earlier daytime bookings are called next first. Backend tests (`dotnet test MedicalApp.sln`) must still pass.
- **Backend bug fixes (user decision: fix in Backend/)**: (1) In `AppointmentService.UpdateStatusAsync`, check "cancellation only while Waiting" against the appointment's queue status BEFORE overwriting `QueueStatus`, so a doctor can cancel a Waiting appointment via `PUT /api/appointment/{id}/status`. (2) In `DoctorService` (patient history and consultation patient card), use `User.DateOfBirth` when present, otherwise fall back to `User.Age` (`int?` on `User`). Each fix gets a regression test in `tests/MedicalApp.Tests`.
- Note: "today's" seeded queue only exists on the day the seeder runs; the seeder should top up today's queue on each startup if today has no appointments for the main demo doctor.

## 8. Quality bar
- Unit tests (Vitest): BFF request forwarding, ApiResponse unwrapping/ApiError, single-flight refresh, proxy route guard decisions, date/time formatting, Zod schemas.
- Component tests (RTL): slot picker, booking form, consultation medications form, queue tracker states.
- E2E (Playwright, against the local backend with seeded data): the demo loop — demo patient books today → demo doctor calls next and completes the consultation → patient sees the record.
- Every page has loading, empty, and error states. Accessible forms (labels, keyboard, focus).
- README: what it is, screenshots/GIF, stack, how to run backend + frontend locally, demo accounts.

## 9. Left to the builder
Visual design details (palette, typography, layout) within "clean, clinical, credible"; component breakdown inside each feature; exact query-key naming; copy text; whether the booking flow is a dialog or a page; how many seeded doctors/patients beyond the minimum above.

## 10. Calls made by the designer (not explicitly chosen by the user)
- English UI, LTR; backend display text ignored in favor of frontend labels.
- Polling (10 s) instead of real-time.
- Demo credentials live only in Next.js server env; demo buttons log in server-side.
- Patient-only self-registration in v1.
- Feature-based folder structure; TanStack Query via BFF for all authenticated data.
- Hosting deferred until v1 runs locally (note: when hosted, all users share the Next server's IP toward the backend, so backend rate limits and forwarded-IP handling must be revisited).
- **(From builder check)** Same-day slot picker shows all unbooked slots returned by the backend for today (marking earlier hours rather than hiding them) so a visitor or E2E test can complete the full booking-to-consultation loop at any hour of the day.
- **(From builder check)** Today's seeded waiting queue uses late evening slots (`20:00`, `20:20`, `20:40`) so daytime bookings jump to the front of `Call next`.
