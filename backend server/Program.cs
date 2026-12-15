using System.Text;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using FirebaseAdmin;
using Google.Apis.Auth.OAuth2;
using MedicalApp.API.Data;
using MedicalApp.API.Middleware;
using MedicalApp.API.Services.Implementations;
using MedicalApp.API.Services.Interfaces;
using MedicalApp.API.Data.Repositories;
using Microsoft.AspNetCore.RateLimiting;
using System.Threading.RateLimiting;

var builder = WebApplication.CreateBuilder(args);

// ===== Database Context =====
// Tests replace this registration with an in-memory database.
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddHttpContextAccessor();

// ===== HttpClient =====
builder.Services.AddHttpClient();

// ===== Firebase Admin SDK =====
var firebaseCredPath = Environment.GetEnvironmentVariable("GOOGLE_APPLICATION_CREDENTIALS")
    ?? builder.Configuration.GetSection("Firebase")["CredentialPath"];
if (!string.IsNullOrEmpty(firebaseCredPath) && File.Exists(firebaseCredPath))
{
    #pragma warning disable CS0618
    FirebaseApp.Create(new AppOptions
    {
        Credential = GoogleCredential.FromFile(firebaseCredPath)
    });
    #pragma warning restore CS0618
}

// ===== JWT Authentication =====
var jwtSettings = builder.Configuration.GetSection("JwtSettings");

// Fail fast on a missing, placeholder or short signing key.
var jwtKey = jwtSettings["SecretKey"];
if (string.IsNullOrWhiteSpace(jwtKey) || jwtKey.StartsWith('<') || Encoding.UTF8.GetByteCount(jwtKey) < 32)
    throw new InvalidOperationException(
        "JwtSettings:SecretKey must be set (environment variable JwtSettings__SecretKey) and be at least 32 bytes long.");
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtSettings["Issuer"],
        ValidAudience = jwtSettings["Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(jwtKey)),
        ClockSkew = TimeSpan.Zero
    };

    // Return JSON errors instead of HTML (important for Flutter)
    options.Events = new JwtBearerEvents
    {
        OnChallenge = context =>
        {
            context.HandleResponse();
            context.Response.StatusCode = 401;
            context.Response.ContentType = "application/json";
            var result = System.Text.Json.JsonSerializer.Serialize(new
            {
                isSuccess = false,
                message = "You are not authorized to access this resource. Please sign in.",
                statusCode = 401
            });
            return context.Response.WriteAsync(result);
        },
        OnForbidden = context =>
        {
            context.Response.StatusCode = 403;
            context.Response.ContentType = "application/json";
            var result = System.Text.Json.JsonSerializer.Serialize(new
            {
                isSuccess = false,
                message = "You do not have permission to access this resource",
                statusCode = 403
            });
            return context.Response.WriteAsync(result);
        }
    };
});

// ===== Register Services (Dependency Injection) =====
builder.Services.AddScoped(typeof(IGenericRepository<>), typeof(GenericRepository<>));
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();

builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IPatientService, PatientService>();
builder.Services.AddScoped<IDoctorService, DoctorService>();
builder.Services.AddScoped<IAppointmentService, AppointmentService>();
builder.Services.AddScoped<IMedicalRecordService, MedicalRecordService>();
builder.Services.AddScoped<IClinicService, ClinicService>();
builder.Services.AddScoped<IReviewService, ReviewService>();
builder.Services.AddScoped<ITelegramOtpService, TelegramOtpService>();
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<ICommunityService, CommunityService>();
builder.Services.AddScoped<IFirebaseNotificationService, FirebaseNotificationService>();

// ===== Hosted Background Services =====
builder.Services.AddHostedService<AppointmentReminderWorker>();

// ===== AutoMapper =====
builder.Services.AddAutoMapper(AppDomain.CurrentDomain.GetAssemblies());

// ===== Controllers & JSON Options =====
builder.Services.AddControllers(options =>
    {
        options.Filters.Add<ValidationFilterAttribute>(); // Global validation filter
    })
    .AddJsonOptions(options =>
    {
        // Convert enums to strings in JSON (easier for Flutter to parse)
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
        options.JsonSerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase;
        options.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
        options.JsonSerializerOptions.Converters.Add(new MedicalApp.API.Helpers.TrimStringConverter());
    });

// ===== CORS (Allow Flutter app to connect) =====
builder.Services.AddCors(options =>
{
    // Cors:AllowedOrigins (comma separated, env Cors__AllowedOrigins) limits browser origins.
    // When it is empty every origin is allowed, which is only suitable for development.
    var allowedOrigins = (builder.Configuration["Cors:AllowedOrigins"] ?? "")
        .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
    options.AddPolicy("AllowAll", policy =>
    {
        if (allowedOrigins.Length > 0)
            policy.WithOrigins(allowedOrigins).AllowAnyMethod().AllowAnyHeader()
                  .WithExposedHeaders("X-Total-Count", "X-Page", "X-Page-Size", "X-Total-Pages");
        else
            policy.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader()
                  .WithExposedHeaders("X-Total-Count", "X-Page", "X-Page-Size", "X-Total-Pages");
    });
});

// ===== Swagger =====
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Medical App API",
        Version = "v1",
        Description = "Backend API for the Medical Application - Built for Flutter Integration"
    });

    // Add JWT auth to Swagger
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header. Example: \"Bearer {token}\"",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });

    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

// ===== Rate Limiting =====
// Per client IP. Behind a reverse proxy set ASPNETCORE_FORWARDEDHEADERS_ENABLED=true
// so the real client IP is used instead of the proxy address.
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.OnRejected = async (ctx, ct) =>
    {
        ctx.HttpContext.Response.ContentType = "application/json";
        await ctx.HttpContext.Response.WriteAsync(
            "{\"isSuccess\":false,\"message\":\"Too many requests. Please try again later.\",\"statusCode\":429}", ct);
    };

    static string Key(HttpContext c) => c.Connection.RemoteIpAddress?.ToString() ?? "unknown";
    int authLimit = builder.Configuration.GetValue("RateLimiting:AuthPerMinute", 5);
    int uploadLimit = builder.Configuration.GetValue("RateLimiting:UploadPerMinute", 5);
    int generalLimit = builder.Configuration.GetValue("RateLimiting:GeneralPerMinute", 300);

    options.AddPolicy("AuthRateLimit", ctx => RateLimitPartition.GetFixedWindowLimiter(
        "auth:" + Key(ctx), _ => new FixedWindowRateLimiterOptions
        { PermitLimit = authLimit, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));

    options.AddPolicy("UploadRateLimit", ctx => RateLimitPartition.GetFixedWindowLimiter(
        "upload:" + Key(ctx), _ => new FixedWindowRateLimiterOptions
        { PermitLimit = uploadLimit, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));

    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(ctx =>
        RateLimitPartition.GetFixedWindowLimiter("all:" + Key(ctx), _ => new FixedWindowRateLimiterOptions
        { PermitLimit = generalLimit, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
});

var app = builder.Build();

// Apply pending EF Core migrations at startup
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    try
    {
        if (db.Database.IsRelational())
            db.Database.Migrate();
    }
    catch (Exception ex)
    {
        var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
        logger.LogError(ex, "Database migration failed");
    }
}

// Optional first admin account, created from configuration (never stored in the repo).
// Set Admin__Phone, Admin__Password (min 8 chars) and optionally Admin__Name.
using (var scope = app.Services.CreateScope())
{
    var cfg = app.Configuration.GetSection("Admin");
    var phone = cfg["Phone"]?.Trim();
    var password = cfg["Password"];
    if (!string.IsNullOrEmpty(phone) && !string.IsNullOrEmpty(password) && password.Length >= 8)
    {
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        if (!db.Users.Any(u => u.PhoneNumber == phone))
        {
            db.Users.Add(new MedicalApp.API.Models.Entities.User
            {
                FullName = cfg["Name"] ?? "Administrator",
                PhoneNumber = phone,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(password),
                Role = MedicalApp.API.Models.Enums.UserRole.Admin,
                IsApproved = true
            });
            db.SaveChanges();
        }
    }
}

await MedicalApp.API.Data.DemoSeeder.SeedAsync(app.Services, app.Configuration);

// ===== Middleware Pipeline =====

// Honors X-Forwarded-For/Proto when ASPNETCORE_FORWARDEDHEADERS_ENABLED=true (reverse proxy hosting).
app.UseForwardedHeaders();

// Global exception handler (MUST be first)
app.UseMiddleware<GlobalExceptionMiddleware>();

// Swagger (Development & Production for testing)
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "Medical App API v1");
        c.RoutePrefix = string.Empty; // Swagger at root URL
    });
}

app.UseHttpsRedirection();
app.UseStaticFiles(); // Serve uploaded files (licenses, profile images)
app.UseCors("AllowAll");
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
