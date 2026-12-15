using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace MedicalApp.Tests;

public static class Helpers
{
    public static async Task<JsonElement> Json(this HttpResponseMessage r)
        => (await r.Content.ReadFromJsonAsync<JsonElement>());

    public static object PatientDto(string phone, string password = "Password123") => new
    {
        name = "Test Patient", phone, age = 30, password, confirmPassword = password
    };

    public static object DoctorDto(string phone, string password = "Password123") => new
    {
        name = "Dr Test", phone, password, confirmPassword = password,
        specialization = "Cardiology", licenseFileUrl = "http://localhost/api/upload/license/x.jpg"
    };

    public static async Task<string> LoginToken(HttpClient c, string phone, string password)
    {
        var r = await c.PostAsJsonAsync("/api/auth/login", new { phone, password });
        r.EnsureSuccessStatusCode();
        return (await r.Json()).GetProperty("data").GetProperty("token").GetString()!;
    }

    public static HttpClient WithToken(this HttpClient c, string token)
    {
        c.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return c;
    }
}
