# Medicare Backend

REST API for a medical appointments app (the Medicare mobile app), built with ASP.NET Core 8 and SQL Server.

## Features
- Auth: register/login with JWT access and refresh tokens, OTP via Telegram bot, password reset
- Patients, doctors and clinics, with doctor schedules and clinic assignments
- Appointment booking and doctor consultation flow (diagnosis, medications, instructions)
- Medical records, family members, favorites and reviews
- Community posts and comments
- Push notifications (Firebase)
- Global exception middleware, request validation, standard API response wrapper

## Stack
ASP.NET Core 8, Entity Framework Core (SQL Server, migrations), AutoMapper, FluentValidation, BCrypt, JWT, Swagger, Firebase Admin

## Run locally
1. Install the .NET 8 SDK and SQL Server.
2. Fill in `appsettings.json` (connection string, JWT secret of 32+ characters, Telegram bot token, Firebase credentials path). Use user-secrets or environment variables for real values.
3. `dotnet ef database update`
4. `dotnet run` (Swagger UI is available on the dev URL)

See `API_DOCUMENTATION.md` for the endpoints and `CHANGELOG.md` for API changes.

## Configuration (environment variables)

- `JwtSettings__SecretKey` (required, 32+ bytes), `ConnectionStrings__DefaultConnection`
- `Admin__Phone`, `Admin__Password`, `Admin__Name` create the first admin on startup
- `Cors__AllowedOrigins` comma separated list of browser origins (empty allows all, development only)
- `ASPNETCORE_FORWARDEDHEADERS_ENABLED=true` when running behind a proxy
- Rotate any password or key that was ever committed or shared.

## Tests

`dotnet test MedicalApp.sln` runs auth, upload, rate limit and booking tests against an in-memory database.
