using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.DependencyInjection;
using MedicalApp.API.Data;
using MedicalApp.API.Models.Entities;
using MedicalApp.API.Models.Enums;

namespace MedicalApp.Tests;

public class BookingTests : IClassFixture<TestFactory>
{
    private readonly TestFactory _factory;
    public BookingTests(TestFactory f) => _factory = f;

    private async Task<(int doctorId, DateTime date)> SeedDoctorAsync()
    {
        var date = DateTime.UtcNow.Date.AddDays(3);
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var user = new User { FullName = "Dr Seed", PhoneNumber = "01200000001", PasswordHash = "x", Role = UserRole.Doctor };
        db.Users.Add(user);
        var clinic = new Clinic { Name = "Test Clinic", Government = "Cairo", Area = "Nasr City" };
        db.Clinics.Add(clinic);
        await db.SaveChangesAsync();
        var doctor = new Doctor { UserId = user.Id, Specialization = "Cardiology", ConsultationFee = 200 };
        db.Doctors.Add(doctor);
        await db.SaveChangesAsync();
        db.DoctorSchedules.Add(new DoctorSchedule
        {
            DoctorId = doctor.Id, ClinicId = clinic.Id, DayOfWeek = date.DayOfWeek,
            StartTime = TimeSpan.FromHours(9), EndTime = TimeSpan.FromHours(17), SlotDurationMinutes = 20
        });
        await db.SaveChangesAsync();
        return (doctor.Id, date);
    }

    private async Task<HttpClient> PatientClientAsync(string phone)
    {
        var c = _factory.CreateClient();
        var reg = await c.PostAsJsonAsync("/api/auth/register/patient", Helpers.PatientDto(phone));
        var token = (await reg.Json()).GetProperty("data").GetProperty("token").GetString()!;
        return c.WithToken(token);
    }

    [Fact]
    public async Task Booking_works_and_the_same_slot_cannot_be_booked_twice()
    {
        var (doctorId, date) = await SeedDoctorAsync();
        var p1 = await PatientClientAsync("01211111111");
        var p2 = await PatientClientAsync("01222222222");
        var body = new { doctorId, appointmentDate = date, startTime = "10:00:00" };

        var first = await p1.PostAsJsonAsync("/api/appointment", body);
        Assert.Equal(HttpStatusCode.Created, first.StatusCode);

        var second = await p2.PostAsJsonAsync("/api/appointment", body);
        Assert.Equal(HttpStatusCode.Conflict, second.StatusCode);

        var other = await p2.PostAsJsonAsync("/api/appointment", new { doctorId, appointmentDate = date, startTime = "10:20:00" });
        Assert.Equal(HttpStatusCode.Created, other.StatusCode);
    }

    [Fact]
    public async Task Booking_outside_working_hours_is_rejected_and_needs_login()
    {
        var (doctorId, date) = await SeedDoctorAsync();
        var p = await PatientClientAsync("01233333333");
        var late = await p.PostAsJsonAsync("/api/appointment", new { doctorId, appointmentDate = date, startTime = "20:00:00" });
        Assert.Equal(HttpStatusCode.BadRequest, late.StatusCode);

        var anon = _factory.CreateClient();
        var r = await anon.PostAsJsonAsync("/api/appointment", new { doctorId, appointmentDate = date, startTime = "10:00:00" });
        Assert.Equal(HttpStatusCode.Unauthorized, r.StatusCode);
    }

    [Fact]
    public async Task List_endpoints_paginate_with_headers()
    {
        var (doctorId, date) = await SeedDoctorAsync();
        var p = await PatientClientAsync("01244444444");
        foreach (var t in new[] { "09:00:00", "09:20:00", "09:40:00" })
            Assert.Equal(HttpStatusCode.Created, (await p.PostAsJsonAsync("/api/appointment", new { doctorId, appointmentDate = date, startTime = t })).StatusCode);

        var page = await p.GetAsync("/api/appointment/patient?page=1&pageSize=2");
        Assert.Equal(HttpStatusCode.OK, page.StatusCode);
        Assert.Equal("3", page.Headers.GetValues("X-Total-Count").Single());
        Assert.Equal(2, (await page.Json()).GetProperty("data").GetArrayLength());

        var page2 = await p.GetAsync("/api/appointment/patient?page=2&pageSize=2");
        Assert.Equal(1, (await page2.Json()).GetProperty("data").GetArrayLength());
    }
}
