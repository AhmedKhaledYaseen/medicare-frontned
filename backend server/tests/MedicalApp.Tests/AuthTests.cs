using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.EntityFrameworkCore;
using MedicalApp.API.Data;
using MedicalApp.API.Services.Implementations;

namespace MedicalApp.Tests;

public class AuthTests : IClassFixture<TestFactory>
{
    private readonly TestFactory _factory;
    public AuthTests(TestFactory f) => _factory = f;

    [Fact]
    public async Task Patient_can_register_and_login()
    {
        var c = _factory.CreateClient();
        var reg = await c.PostAsJsonAsync("/api/auth/register/patient", Helpers.PatientDto("01111111111"));
        Assert.Equal(HttpStatusCode.Created, reg.StatusCode);
        var data = (await reg.Json()).GetProperty("data");
        Assert.False(string.IsNullOrEmpty(data.GetProperty("token").GetString()));

        var login = await c.PostAsJsonAsync("/api/auth/login", new { phone = "01111111111", password = "Password123" });
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
    }

    [Fact]
    public async Task Password_shorter_than_8_is_rejected()
    {
        var c = _factory.CreateClient();
        var reg = await c.PostAsJsonAsync("/api/auth/register/patient", Helpers.PatientDto("01122222222", "short12"));
        Assert.Equal(HttpStatusCode.BadRequest, reg.StatusCode);
    }

    [Fact]
    public async Task Wrong_password_gives_401_and_five_failures_lock_the_account()
    {
        var c = _factory.CreateClient();
        await c.PostAsJsonAsync("/api/auth/register/patient", Helpers.PatientDto("01133333333"));

        for (int i = 0; i < 5; i++)
        {
            var bad = await c.PostAsJsonAsync("/api/auth/login", new { phone = "01133333333", password = "wrong-password" });
            Assert.Equal(HttpStatusCode.Unauthorized, bad.StatusCode);
        }
        // Locked now: even the right password is refused.
        var locked = await c.PostAsJsonAsync("/api/auth/login", new { phone = "01133333333", password = "Password123" });
        Assert.Equal((HttpStatusCode)429, locked.StatusCode);
    }

    [Fact]
    public async Task Refresh_token_is_stored_hashed_and_rotates()
    {
        var c = _factory.CreateClient();
        var reg = await c.PostAsJsonAsync("/api/auth/register/patient", Helpers.PatientDto("01144444444"));
        var raw = (await reg.Json()).GetProperty("data").GetProperty("refreshToken").GetString()!;

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            var stored = await db.RefreshTokens.IgnoreQueryFilters().Select(t => t.Token).ToListAsync();
            Assert.DoesNotContain(raw, stored);
            Assert.Contains(AuthService.HashToken(raw), stored);
        }

        var refreshed = await c.PostAsJsonAsync("/api/auth/refresh-token", new { refreshToken = raw });
        Assert.Equal(HttpStatusCode.OK, refreshed.StatusCode);
        // The old token is revoked after use.
        var again = await c.PostAsJsonAsync("/api/auth/refresh-token", new { refreshToken = raw });
        Assert.Equal(HttpStatusCode.Unauthorized, again.StatusCode);
    }

    [Fact]
    public async Task Doctor_needs_admin_approval_before_login()
    {
        var c = _factory.CreateClient();
        var reg = await c.PostAsJsonAsync("/api/auth/register/doctor", Helpers.DoctorDto("01155555555"));
        Assert.Equal(HttpStatusCode.Created, reg.StatusCode);
        var data = (await reg.Json()).GetProperty("data");
        Assert.True(data.GetProperty("pendingApproval").GetBoolean());
        Assert.True(string.IsNullOrEmpty(data.TryGetProperty("token", out var t) ? t.GetString() : null));
        var userId = data.GetProperty("userId").GetInt32();

        var blocked = await c.PostAsJsonAsync("/api/auth/login", new { phone = "01155555555", password = "Password123" });
        Assert.Equal(HttpStatusCode.Forbidden, blocked.StatusCode);

        var adminToken = await Helpers.LoginToken(_factory.CreateClient(), "01000000000", "AdminTest#1234");
        var admin = _factory.CreateClient().WithToken(adminToken);
        var approve = await admin.PostAsync($"/api/admin/users/{userId}/approve", null);
        Assert.Equal(HttpStatusCode.OK, approve.StatusCode);

        var ok = await c.PostAsJsonAsync("/api/auth/login", new { phone = "01155555555", password = "Password123" });
        Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
    }

    [Fact]
    public async Task Admin_endpoints_reject_normal_users_and_anonymous()
    {
        var c = _factory.CreateClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await c.GetAsync("/api/admin/users")).StatusCode);

        var reg = await c.PostAsJsonAsync("/api/auth/register/patient", Helpers.PatientDto("01166666666"));
        var token = (await reg.Json()).GetProperty("data").GetProperty("token").GetString()!;
        var patient = _factory.CreateClient().WithToken(token);
        Assert.Equal(HttpStatusCode.Forbidden, (await patient.GetAsync("/api/admin/users")).StatusCode);
    }
}

public class RateLimitTests : IClassFixture<LowRateLimitFactory>
{
    private readonly LowRateLimitFactory _factory;
    public RateLimitTests(LowRateLimitFactory f) => _factory = f;

    [Fact]
    public async Task Auth_endpoints_return_429_after_the_limit()
    {
        var c = _factory.CreateClient();
        var codes = new List<HttpStatusCode>();
        for (int i = 0; i < 5; i++)
            codes.Add((await c.PostAsJsonAsync("/api/auth/login", new { phone = "0100", password = "whatever12" })).StatusCode);
        Assert.Equal(3, codes.Count(x => x == HttpStatusCode.Unauthorized));
        Assert.Equal(2, codes.Count(x => x == (HttpStatusCode)429));
    }
}
