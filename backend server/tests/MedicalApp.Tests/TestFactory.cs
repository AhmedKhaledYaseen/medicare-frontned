using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using MedicalApp.API.Data;

namespace MedicalApp.Tests;

/// <summary>
/// Runs the real API in memory. SQL Server is replaced by the EF in-memory provider and all
/// secrets are test-only values. Each factory instance gets its own database.
/// </summary>
public class TestFactory : WebApplicationFactory<MedicalApp.API.Program>
{
    private readonly string _dbName = Guid.NewGuid().ToString();

    static TestFactory()
    {
        // Program.cs reads the JWT key while building the host, before test configuration
        // is applied, so the test-only key is passed as an environment variable.
        Environment.SetEnvironmentVariable("JwtSettings__SecretKey", "test-only-signing-key-0123456789-abcdefghij");
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        builder.ConfigureAppConfiguration((_, cfg) =>
        {
            cfg.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["JwtSettings:SecretKey"] = "test-only-signing-key-0123456789-abcdefghij",
                ["JwtSettings:Issuer"] = "MedicalApp.API",
                ["JwtSettings:Audience"] = "MedicalApp.Flutter",
                ["RateLimiting:AuthPerMinute"] = "1000",
                ["RateLimiting:UploadPerMinute"] = "1000",
                ["Admin:Phone"] = "01000000000",
                ["Admin:Password"] = "AdminTest#1234",
            });
        });
        builder.ConfigureServices(services =>
        {
            services.RemoveAll(typeof(DbContextOptions<ApplicationDbContext>));
            services.RemoveAll(typeof(DbContextOptions));
            services.AddDbContext<ApplicationDbContext>(o => o
                .UseInMemoryDatabase(_dbName)
                .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning)));
        });
    }
}

/// <summary>Same as TestFactory but with a very low auth rate limit.</summary>
public class LowRateLimitFactory : TestFactory
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.ConfigureAppConfiguration((_, cfg) =>
            cfg.AddInMemoryCollection(new Dictionary<string, string?> { ["RateLimiting:AuthPerMinute"] = "3" }));
    }
}
