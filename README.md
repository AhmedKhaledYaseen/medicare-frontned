# Medicare — Full-Stack Medical Appointments & Live Clinic Queue

Full-stack healthcare booking and live clinic queue platform combining a **Next.js 16 + TypeScript** Backend-for-Frontend (BFF) web application with an **ASP.NET Core 8 + SQL Server** REST API (`backend server/`).

```text
Browser (http://localhost:3000)
   │  httpOnly cookies (mc_at / mc_rt) — tokens never exposed to client JS
   ▼
Next.js 16 App Router & BFF (root, port 3000)
   │  Bearer JWT + single-flight refresh + multipart upload streaming
   ▼
ASP.NET Core 8 Web API ("backend server/", port 5002)
   │  Entity Framework Core 8
   ▼
SQL Server (MedicalAppDb)
```

---

## Repository Structure

```text
.
├── src/                        # Next.js 16 App Router frontend & BFF
│   ├── app/                    # Public, Patient, Doctor routes + /api/session/* & /api/bff/*
│   ├── components/             # Shared layout shells, navigation, shadcn/ui primitives
│   ├── features/               # Auth, doctors, booking, queue, consultation, records, family, profile
│   ├── lib/                    # BFF client/server helpers, single-flight refresh, formatters, types
│   └── proxy.ts                # Role-based route guards & proactive token refresh
├── e2e/                        # Playwright end-to-end tests (demo loop, route smoke, secondary flows)
├── backend server/             # ASP.NET Core 8 Web API & EF Core migrations
│   ├── Controllers/            # REST endpoints (/api/auth, /api/doctor, /api/appointment, ...)
│   ├── Services/               # Booking, live queue, consultations, medical records, reviews
│   ├── Data/                   # ApplicationDbContext & idempotent DemoSeeder
│   ├── Migrations/             # EF Core SQL Server migrations (auto-applied on startup)
│   ├── tests/                  # xUnit + WebApplicationFactory integration tests (MedicalApp.Tests)
│   └── API_DOCUMENTATION.md    # REST endpoint documentation
├── .env.example                # Frontend environment template
└── package.json                # Frontend scripts & dependencies
```

---

## What It Demonstrates

- **Public Doctor Discovery (`/`, `/doctors`, `/doctors/[id]`):** Browse specialists with URL-synced filters (specialization, search, governorate, area, gender, fee range, rating, geolocation), weekly schedules, patient reviews, and a live slot picker.
- **Patient Portal (`/patient/*`):** Book slots for yourself or family dependents with `409 Conflict` double-booking handling, track your **Live Queue** position (10s polling), cancel or reschedule visits, manage family members & favorites, upload profile photos, leave reviews, and read consultation prescriptions.
- **Doctor Portal (`/doctor/*`):** Monitor today's stats, operate the **Live Queue** (`Call Next Patient` with active-consultation confirmation guard, `No Show`, `Cancel`), inspect patient history, complete consultations with dynamic medication prescriptions, and display your clinic-linking QR code.
- **Security & BFF Architecture:**
  - JWT access (`mc_at`) and refresh (`mc_rt`) tokens stay inside `httpOnly`, `sameSite=lax` cookies—browser JavaScript never touches tokens.
  - `src/proxy.ts` enforces role-based route guards (`/patient/*` vs `/doctor/*`) and coordinates a **single-flight refresh lock** so concurrent requests never double-revoke rotated refresh tokens.
  - `/api/bff/[...path]` validates and encodes path segments, enforces `x-mc-bff: 1` on mutations, forwards `X-Total-*` pagination headers, and streams `multipart/form-data` uploads.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 16 (App Router, Turbopack), React 19, TypeScript (strict), Tailwind CSS v4, shadcn/ui (`@base-ui/react`), Lucide Icons |
| **State & Forms** | TanStack Query v5, React Hook Form, Zod v4, `date-fns`, `qrcode.react`, Sonner |
| **Backend** | ASP.NET Core 8, Entity Framework Core 8, SQL Server, AutoMapper, FluentValidation, BCrypt.Net, JWT Bearer, Swagger |
| **Testing** | Vitest + React Testing Library (56 unit/component tests), xUnit + `WebApplicationFactory` (20 backend tests), Playwright Chromium (6 live E2E tests) |

---

## Prerequisites

Install these before running locally:

1. **Node.js 20+** and **npm**
2. **.NET 8 SDK** (`dotnet --version` -> `8.x`)
3. **SQL Server** — any one of:
   - SQL Server Express (`localhost\SQLEXPRESS`)
   - SQL Server LocalDB (`(localdb)\mssqllocaldb`)
   - SQL Server Docker container (`localhost,1433`)

---

## How to Run the Whole Project

You will run **two terminals** side by side: Terminal 1 starts the ASP.NET Core 8 backend (`http://localhost:5002`) and Terminal 2 starts the Next.js 16 frontend (`http://localhost:3000`).

### 1. Clone the Repository

```bash
git clone https://github.com/AhmedKhaledYaseen/medicare-frontned.git
cd medicare-frontned
```

### 2. Start the Backend Server (`backend server/`, port `5002`)

#### Windows (PowerShell)

```powershell
cd "backend server"

$env:ConnectionStrings__DefaultConnection="Server=localhost\SQLEXPRESS;Database=MedicalAppDb;Trusted_Connection=True;TrustServerCertificate=True;"
$env:JwtSettings__SecretKey="medicare-local-dev-secret-key-min-32-bytes"
$env:RateLimiting__AuthPerMinute="100"
$env:Demo__Seed="true"
$env:Demo__Password="DemoPass#123"

dotnet run --launch-profile http
```

> **Using LocalDB?** Change `Server=localhost\SQLEXPRESS` to `Server=(localdb)\mssqllocaldb`.

#### macOS / Linux (Bash / Zsh)

```bash
cd "backend server"

export ConnectionStrings__DefaultConnection="Server=localhost,1433;Database=MedicalAppDb;User Id=sa;Password=YourStrong!Passw0rd;TrustServerCertificate=True;"
export JwtSettings__SecretKey="medicare-local-dev-secret-key-min-32-bytes"
export RateLimiting__AuthPerMinute="100"
export Demo__Seed="true"
export Demo__Password="DemoPass#123"

dotnet run --launch-profile http
```

On first launch, the backend automatically:
1. Creates and migrates `MedicalAppDb` via EF Core.
2. Runs `DemoSeeder` idempotently (2 clinics, 3 approved doctors with 7-day schedules, 4 patients, 1 family dependent, today's evening queue at `20:00–20:40`, 1 completed visit with medical record & review, and a welcome notification).
3. Serves the API and Swagger UI at **`http://localhost:5002`** (health check: `GET http://localhost:5002/api/info/version`).

### 3. Start the Frontend Web App (root directory, port `3000`)

Open a **second terminal** in the repository root:

#### Windows (PowerShell)

```powershell
Copy-Item .env.example .env.local
npm install
npm run dev
```

#### macOS / Linux (Bash / Zsh)

```bash
cp .env.example .env.local
npm install
npm run dev
```

*(Optional — run the optimized production build instead of dev mode:)*

```bash
npm run build
npm run start
```

### 4. Open the Application

Visit **`http://localhost:3000`** in your browser.

---

## Try the Live Clinical Loop (Demo Accounts)

When `Demo__Seed=true` is enabled on the backend, you can sign in with **one click** on `http://localhost:3000` (**Try as Patient** / **Try as Doctor**) or via `/login`:

| Role | Name | Phone | Password |
|---|---|---|---|
| **Patient** | Nadia Mahmoud | `01090000020` | `DemoPass#123` |
| **Doctor** | Dr. Karim Mansour (Cardiology) | `01090000010` | `DemoPass#123` |

**Full end-to-end walkthrough:**
1. Click **Try as Patient** -> open **Find Doctors** -> select **Dr. Karim Mansour** -> pick an open daytime slot and confirm booking.
2. Inspect the **Live Queue Tracker** on the appointment detail page, then click **Sign out**.
3. Click **Try as Doctor** -> open **Live Queue** -> click **Call Next Patient** -> click **Open Consultation**.
4. Enter a diagnosis, add one or more medications, and click **Complete Consultation**.
5. Sign out -> click **Try as Patient** -> open **Medical Records** to inspect the newly saved diagnosis and prescription.

---

## Environment Variables

### Frontend (`.env.local`)

```env
API_BASE_URL=http://localhost:5002
DEMO_PATIENT_PHONE=01090000020
DEMO_DOCTOR_PHONE=01090000010
DEMO_PASSWORD="DemoPass#123"
```

> **Important:** Keep double quotes around `DEMO_PASSWORD="DemoPass#123"` so `#123` is not stripped as an inline `.env` comment.

### Backend (`backend server/`)

| Variable | Required | Description |
|---|---|---|
| `ConnectionStrings__DefaultConnection` | Yes | SQL Server connection string for `MedicalAppDb` |
| `JwtSettings__SecretKey` | Yes | JWT signing secret (at least 32 bytes) |
| `Demo__Seed` | Optional | Set `true` to seed demo doctors, patients, schedules, and today's queue |
| `Demo__Password` | Optional | Password for seeded demo accounts (defaults to `DemoPass#123`) |
| `RateLimiting__AuthPerMinute` | Optional | Auth endpoint rate limit per minute (set `100` for local testing) |
| `Admin__Phone` / `Admin__Password` / `Admin__Name` | Optional | Bootstraps an initial admin user on startup |
| `Cors__AllowedOrigins` | Optional | Comma-separated allowed browser origins |

---

## Running All Tests

```powershell
# 1. Frontend unit & component tests (Vitest + RTL)
npm test

# 2. Frontend lint & production build
npm run lint
npm run build

# 3. Backend integration & unit tests (stop running backend server first if on Windows)
cd "backend server"
dotnet test MedicalApp.sln
cd ..

# 4. Full-stack Playwright E2E tests (requires both Backend :5002 and Frontend :3000 running)
npx playwright install chromium   # first time only
npx playwright test --workers=1
```

---

## Troubleshooting

- **SQL Server connection fails on Windows:** Verify SQL Server Express is running (`Get-Service 'MSSQL$SQLEXPRESS'`) or switch to `(localdb)\mssqllocaldb`.
- **Demo login returns 401:** Confirm the backend was started with `Demo__Seed=true` and `DEMO_PASSWORD="DemoPass#123"` is quoted inside `.env.local`.
- **Port `5002` or `3000` already in use:** Inspect listeners with `Get-NetTCPConnection -LocalPort 5002,3000 -State Listen`.
- **`dotnet test` fails to copy `MedicalApp.API.exe`:** Stop the running `dotnet run` backend terminal first (or run `dotnet test --no-build MedicalApp.sln`).
