using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using MedicalApp.API.Data;
using MedicalApp.API.Models.Entities;
using MedicalApp.API.Models.Enums;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace MedicalApp.Tests;

public class DemoSeedFactory : TestFactory
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.ConfigureAppConfiguration((_, cfg) =>
        {
            cfg.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Demo:Seed"] = "true",
                ["Demo:Password"] = "DemoPass#123",
            });
        });
    }
}

public class DemoAndBugFixTests : IClassFixture<TestFactory>
{
    private readonly TestFactory _factory;

    public DemoAndBugFixTests(TestFactory factory) => _factory = factory;

    private async Task<(int doctorId, int patientId, HttpClient doctorClient, HttpClient patientClient, DateTime date)>
        SetupDoctorAndPatientAsync(string phoneSuffix, int patientAge = 34)
    {
        var date = DateTime.Today.AddDays(2);
        var doctorPhone = $"0150001{phoneSuffix}";
        var patientPhone = $"0150002{phoneSuffix}";

        var doctorClient = _factory.CreateClient();
        var docReg = await doctorClient.PostAsJsonAsync("/api/auth/register/doctor", Helpers.DoctorDto(doctorPhone));
        docReg.EnsureSuccessStatusCode();

        var patientClient = _factory.CreateClient();
        var patReg = await patientClient.PostAsJsonAsync("/api/auth/register/patient", new
        {
            name = "Test Patient",
            phone = patientPhone,
            age = patientAge,
            password = "Password123",
            confirmPassword = "Password123"
        });
        patReg.EnsureSuccessStatusCode();
        var patToken = (await patReg.Json()).GetProperty("data").GetProperty("token").GetString()!;
        patientClient.WithToken(patToken);

        int doctorId;
        int patientId;
        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            var docUser = await db.Users.FirstAsync(u => u.PhoneNumber == doctorPhone);
            docUser.IsApproved = true;

            var doctor = await db.Doctors.FirstAsync(d => d.UserId == docUser.Id);
            doctor.ConsultationFee = 250;
            doctorId = doctor.Id;

            var clinic = new Clinic { Name = "BugFix Clinic", Government = "Cairo", Area = "Maadi" };
            db.Clinics.Add(clinic);
            await db.SaveChangesAsync();

            db.DoctorSchedules.Add(new DoctorSchedule
            {
                DoctorId = doctor.Id,
                ClinicId = clinic.Id,
                DayOfWeek = date.DayOfWeek,
                StartTime = TimeSpan.FromHours(9),
                EndTime = TimeSpan.FromHours(17),
                SlotDurationMinutes = 20,
                IsActive = true
            });

            var patUser = await db.Users.FirstAsync(u => u.PhoneNumber == patientPhone);
            patUser.DateOfBirth = null;
            patUser.Age = patientAge;
            var patient = await db.Patients.FirstAsync(p => p.UserId == patUser.Id);
            patientId = patient.Id;

            await db.SaveChangesAsync();
        }

        var docToken = await Helpers.LoginToken(doctorClient, doctorPhone, "Password123");
        doctorClient.WithToken(docToken);

        return (doctorId, patientId, doctorClient, patientClient, date);
    }

    [Fact]
    public void All_migrations_are_discoverable_by_EF()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseSqlServer("Server=.;Database=Dummy;Trusted_Connection=True;")
            .Options;
        using var db = new ApplicationDbContext(options);

        var migrations = db.Database.GetMigrations().ToList();
        Assert.Contains("20260609120000_ConsultationWorkflowEnhancements", migrations);
    }

    [Fact]
    public void Model_has_no_pending_changes_vs_snapshot()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseSqlServer("Server=.;Database=Dummy;Trusted_Connection=True;")
            .Options;
        using var db = new ApplicationDbContext(options);

        Assert.False(db.Database.HasPendingModelChanges());
    }

    [Fact]
    public async Task Doctor_can_cancel_waiting_appointment_via_status_endpoint()
    {
        var (doctorId, _, doctorClient, patientClient, date) = await SetupDoctorAndPatientAsync("0001");

        var book = await patientClient.PostAsJsonAsync("/api/appointment", new
        {
            doctorId,
            appointmentDate = date,
            startTime = "10:00:00"
        });
        Assert.Equal(HttpStatusCode.Created, book.StatusCode);
        var appointmentId = (await book.Json()).GetProperty("data").GetProperty("id").GetInt32();

        var cancel = await doctorClient.PutAsJsonAsync($"/api/appointment/{appointmentId}/status", new
        {
            status = "Cancelled"
        });
        Assert.Equal(HttpStatusCode.OK, cancel.StatusCode);

        var data = (await cancel.Json()).GetProperty("data");
        Assert.Equal("Cancelled", data.GetProperty("status").GetString());
        Assert.Equal("Refunded", data.GetProperty("queueStatus").GetString());
        Assert.Equal("Processed", data.GetProperty("refundStatus").GetString());
        Assert.Equal("Refunded", data.GetProperty("paymentStatus").GetString());
        Assert.False(data.GetProperty("isPaid").GetBoolean());
    }

    [Fact]
    public async Task Doctor_cannot_cancel_in_progress_appointment_via_status_endpoint()
    {
        var (doctorId, _, doctorClient, patientClient, date) = await SetupDoctorAndPatientAsync("0002");

        var book = await patientClient.PostAsJsonAsync("/api/appointment", new
        {
            doctorId,
            appointmentDate = date,
            startTime = "10:20:00"
        });
        Assert.Equal(HttpStatusCode.Created, book.StatusCode);
        var appointmentId = (await book.Json()).GetProperty("data").GetProperty("id").GetInt32();

        var inProgress = await doctorClient.PutAsJsonAsync($"/api/appointment/{appointmentId}/status", new
        {
            status = "InProgress"
        });
        Assert.Equal(HttpStatusCode.OK, inProgress.StatusCode);

        var cancel = await doctorClient.PutAsJsonAsync($"/api/appointment/{appointmentId}/status", new
        {
            status = "Cancelled"
        });
        Assert.Equal(HttpStatusCode.BadRequest, cancel.StatusCode);
    }

    [Fact]
    public async Task Consultation_and_history_fall_back_to_User_Age_when_DateOfBirth_is_null()
    {
        var (doctorId, patientId, doctorClient, patientClient, date) = await SetupDoctorAndPatientAsync("0003", patientAge: 34);

        var book = await patientClient.PostAsJsonAsync("/api/appointment", new
        {
            doctorId,
            appointmentDate = date,
            startTime = "11:00:00"
        });
        Assert.Equal(HttpStatusCode.Created, book.StatusCode);
        var appointmentId = (await book.Json()).GetProperty("data").GetProperty("id").GetInt32();

        var consultation = await doctorClient.GetAsync($"/api/doctor/consultation/{appointmentId}");
        Assert.Equal(HttpStatusCode.OK, consultation.StatusCode);
        var consultPatientAge = (await consultation.Json())
            .GetProperty("data").GetProperty("patient").GetProperty("age").GetInt32();
        Assert.Equal(34, consultPatientAge);

        var history = await doctorClient.GetAsync($"/api/doctor/patients/{patientId}/history");
        Assert.Equal(HttpStatusCode.OK, history.StatusCode);
        var historyAge = (await history.Json())
            .GetProperty("data").GetProperty("age").GetInt32();
        Assert.Equal(34, historyAge);
    }

    [Fact]
    public async Task Demo_loop_works_end_to_end_via_api()
    {
        using var factory = new DemoSeedFactory();
        var patientClient = factory.CreateClient();
        var patientToken = await Helpers.LoginToken(patientClient, "01090000020", "DemoPass#123");
        patientClient.WithToken(patientToken);

        var profileRes = await patientClient.GetAsync("/api/patient/profile");
        Assert.Equal(HttpStatusCode.OK, profileRes.StatusCode);
        var patientId = (await profileRes.Json()).GetProperty("data").GetProperty("id").GetInt32();

        var doctorsRes = await patientClient.GetAsync("/api/doctor");
        Assert.Equal(HttpStatusCode.OK, doctorsRes.StatusCode);
        var doctorsJson = await doctorsRes.Json();
        var mainDoc = doctorsJson.GetProperty("data").EnumerateArray()
            .First(d => d.GetProperty("fullName").GetString() == "Dr. Karim Mansour");
        var doctorId = mainDoc.GetProperty("id").GetInt32();

        var todayStr = DateTime.Today.ToString("yyyy-MM-dd");
        var slotsRes = await patientClient.GetAsync($"/api/doctor/{doctorId}/available-slots?date={todayStr}");
        Assert.Equal(HttpStatusCode.OK, slotsRes.StatusCode);
        var openSlot = (await slotsRes.Json()).GetProperty("data").EnumerateArray()
            .First(s => s.GetProperty("isAvailable").GetBoolean());
        var startTime = openSlot.GetProperty("time").GetString()!;

        var bookRes = await patientClient.PostAsJsonAsync("/api/appointment", new
        {
            doctorId,
            appointmentDate = DateTime.Today,
            startTime,
            notes = "API demo loop"
        });
        Assert.Equal(HttpStatusCode.Created, bookRes.StatusCode);
        var appointmentId = (await bookRes.Json()).GetProperty("data").GetProperty("id").GetInt32();

        var doctorClient = factory.CreateClient();
        var doctorToken = await Helpers.LoginToken(doctorClient, "01090000010", "DemoPass#123");
        doctorClient.WithToken(doctorToken);

        var callNext = await doctorClient.PostAsync("/api/appointment/queue/call-next", null);
        Assert.Equal(HttpStatusCode.OK, callNext.StatusCode);
        var calledId = (await callNext.Json()).GetProperty("data").GetProperty("id").GetInt32();
        Assert.Equal(appointmentId, calledId);

        var consultRes = await doctorClient.GetAsync($"/api/doctor/consultation/{appointmentId}");
        Assert.Equal(HttpStatusCode.OK, consultRes.StatusCode);

        var completeRes = await doctorClient.PostAsJsonAsync($"/api/doctor/consultation/{appointmentId}/complete", new
        {
            diagnosis = "Acute seasonal bronchitis",
            instructions = "Hydrate and rest",
            medications = new[]
            {
                new { name = "Azithromycin", category = "Antibiotic", dosage = "500mg daily", duration = "5 days" }
            }
        });
        Assert.Equal(HttpStatusCode.OK, completeRes.StatusCode);

        var recordsRes = await patientClient.GetAsync($"/api/medicalrecord/patient/{patientId}");
        Assert.Equal(HttpStatusCode.OK, recordsRes.StatusCode);
        var records = (await recordsRes.Json()).GetProperty("data").EnumerateArray().ToList();
        Assert.Contains(records, r => r.GetProperty("diagnosis").GetString() == "Acute seasonal bronchitis");
    }

    [Fact]
    public async Task DemoSeeder_is_idempotent_and_seeds_loop_prerequisites()
    {
        using var factory = new DemoSeedFactory();
        _ = factory.CreateClient(); // triggers host startup + initial seed

        var config = factory.Services.GetRequiredService<IConfiguration>();
        await DemoSeeder.SeedAsync(factory.Services, config); // second call must be a no-op

        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

        Assert.Equal(2, await db.Clinics.CountAsync());
        Assert.Equal(3, await db.Doctors.CountAsync());
        Assert.Equal(4, await db.Patients.CountAsync());

        var mainDoctorUser = await db.Users.SingleAsync(u => u.PhoneNumber == DemoSeeder.MainDoctorPhone);
        Assert.True(mainDoctorUser.IsApproved);
        Assert.Equal("Dr. Karim Mansour", mainDoctorUser.FullName);

        var mainDoctor = await db.Doctors.SingleAsync(d => d.UserId == mainDoctorUser.Id);
        Assert.Equal(7, await db.DoctorSchedules.CountAsync(s => s.DoctorId == mainDoctor.Id));

        var todayQueueCount = await db.Appointments.CountAsync(a =>
            a.DoctorId == mainDoctor.Id &&
            a.AppointmentDate.Date == DateTime.Today &&
            a.QueueStatus == QueueStatus.Waiting);
        Assert.Equal(3, todayQueueCount);

        var mainPatientUser = await db.Users.SingleAsync(u => u.PhoneNumber == DemoSeeder.MainPatientPhone);
        var mainPatient = await db.Patients.SingleAsync(p => p.UserId == mainPatientUser.Id);
        Assert.Equal(1, await db.FamilyMembers.CountAsync(fm => fm.PatientId == mainPatient.Id));
        Assert.Equal(1, await db.MedicalRecords.CountAsync(mr => mr.PatientId == mainPatient.Id));
        Assert.Equal(1, await db.Reviews.CountAsync(r => r.PatientId == mainPatient.Id));

        // Simulate next calendar day: shift seeded past appointment date and re-run DemoSeeder
        var pastAppt = await db.Appointments.SingleAsync(a =>
            a.PatientId == mainPatient.Id && a.Status == AppointmentStatus.Completed);
        pastAppt.AppointmentDate = DateTime.Today.AddDays(-10);
        await db.SaveChangesAsync();

        await DemoSeeder.SeedAsync(factory.Services, config);

        Assert.Equal(1, await db.MedicalRecords.CountAsync(mr => mr.PatientId == mainPatient.Id));
        Assert.Equal(1, await db.Reviews.CountAsync(r => r.PatientId == mainPatient.Id));
    }
}
