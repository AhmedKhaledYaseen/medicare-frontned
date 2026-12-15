using System.Text.Json;
using MedicalApp.API.DTOs.MedicalRecord;
using MedicalApp.API.Models.Entities;
using MedicalApp.API.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace MedicalApp.API.Data
{
    public static class DemoSeeder
    {
        public const string MainDoctorPhone = "01090000010";
        public const string MainPatientPhone = "01090000020";

        public static async Task SeedAsync(IServiceProvider services, IConfiguration config)
        {
            if (!config.GetValue<bool>("Demo:Seed"))
                return;

            var password = config["Demo:Password"] ?? "DemoPass#123";
            var passwordHash = BCrypt.Net.BCrypt.HashPassword(password);

            using var scope = services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

            // 1. Seed Clinics (idempotent by Name)
            var clinic1 = await EnsureClinicAsync(db, new Clinic
            {
                Name = "Nile Heart & Care Clinic",
                Government = "Cairo",
                Area = "Maadi",
                Address = "15 Road 9, Maadi, Cairo",
                PhoneNumber = "0223580001",
                Latitude = 30.0074,
                Longitude = 31.2610,
                IsActive = true
            });

            var clinic2 = await EnsureClinicAsync(db, new Clinic
            {
                Name = "Zamalek Specialist Medical Center",
                Government = "Cairo",
                Area = "Zamalek",
                Address = "28 26th of July Corridor, Zamalek, Cairo",
                PhoneNumber = "0227350002",
                Latitude = 30.0609,
                Longitude = 31.2197,
                IsActive = true
            });

            // 2. Seed Approved Doctors + Clinic Links + 7-day Schedules
            var mainDoctor = await EnsureDoctorAsync(db,
                phone: MainDoctorPhone,
                fullName: "Dr. Karim Mansour",
                email: "karim.mansour@medicare.demo",
                specialization: "Cardiology",
                bio: "Consultant cardiologist specializing in preventive cardiology and echocardiography.",
                experienceYears: 14,
                fee: 350m,
                rating: 4.9,
                ratingCount: 1,
                gender: Gender.Male,
                age: 42,
                passwordHash: passwordHash,
                clinic: clinic1,
                startHour: 9,
                endHour: 21);

            await EnsureDoctorAsync(db,
                phone: "01090000011",
                fullName: "Dr. Salma El-Sayed",
                email: "salma.elsayed@medicare.demo",
                specialization: "Dermatology",
                bio: "Board-certified dermatologist focusing on clinical dermatology and skin allergies.",
                experienceYears: 9,
                fee: 300m,
                rating: 4.8,
                ratingCount: 1,
                gender: Gender.Female,
                age: 35,
                passwordHash: passwordHash,
                clinic: clinic2,
                startHour: 10,
                endHour: 18);

            await EnsureDoctorAsync(db,
                phone: "01090000012",
                fullName: "Dr. Omar Hassan",
                email: "omar.hassan@medicare.demo",
                specialization: "Pediatrics",
                bio: "Senior pediatrician providing newborn care, vaccinations, and developmental follow-ups.",
                experienceYears: 11,
                fee: 250m,
                rating: 4.7,
                ratingCount: 1,
                gender: Gender.Male,
                age: 39,
                passwordHash: passwordHash,
                clinic: clinic1,
                startHour: 9,
                endHour: 17);

            // 3. Seed Demo Patients
            var mainPatient = await EnsurePatientAsync(db,
                phone: MainPatientPhone,
                fullName: "Nadia Mahmoud",
                email: "nadia.mahmoud@medicare.demo",
                gender: Gender.Female,
                age: 29,
                bloodType: "O+",
                allergies: "Penicillin",
                chronicDiseases: "Mild seasonal asthma",
                passwordHash: passwordHash);

            var queuePatient1 = await EnsurePatientAsync(db,
                phone: "01090000021",
                fullName: "Tarek Ibrahim",
                email: "tarek.ibrahim@medicare.demo",
                gender: Gender.Male,
                age: 45,
                bloodType: "A+",
                allergies: null,
                chronicDiseases: "Hypertension",
                passwordHash: passwordHash);

            var queuePatient2 = await EnsurePatientAsync(db,
                phone: "01090000022",
                fullName: "Mona Adel",
                email: "mona.adel@medicare.demo",
                gender: Gender.Female,
                age: 36,
                bloodType: "B+",
                allergies: null,
                chronicDiseases: null,
                passwordHash: passwordHash);

            var queuePatient3 = await EnsurePatientAsync(db,
                phone: "01090000023",
                fullName: "Hossam Nabil",
                email: "hossam.nabil@medicare.demo",
                gender: Gender.Male,
                age: 52,
                bloodType: "AB+",
                allergies: "Aspirin",
                chronicDiseases: "Type 2 Diabetes",
                passwordHash: passwordHash);

            // 4. Seed Family Member for Main Demo Patient
            var hasFamilyMember = await db.FamilyMembers.AnyAsync(fm =>
                fm.PatientId == mainPatient.Id && fm.Name == "Youssef Mahmoud");
            if (!hasFamilyMember)
            {
                db.FamilyMembers.Add(new FamilyMember
                {
                    PatientId = mainPatient.Id,
                    Name = "Youssef Mahmoud",
                    Relation = RelationType.Child,
                    Gender = Gender.Male,
                    Age = 7
                });
                await db.SaveChangesAsync();
            }

            // 5. Seed Today's Evening Demo Queue (20:00, 20:20, 20:40) so daytime slots remain open
            //    and any daytime booking by the demo patient is called FIRST by CallNextPatient.
            var today = DateTime.Today;
            var queueSpecs = new (Patient patient, TimeSpan startTime, int queueNumber, string notes)[]
            {
                (queuePatient1, new TimeSpan(20, 0, 0), 1, "Routine blood pressure follow-up"),
                (queuePatient2, new TimeSpan(20, 20, 0), 2, "Annual ECG screening"),
                (queuePatient3, new TimeSpan(20, 40, 0), 3, "Medication refill check")
            };

            foreach (var (patient, startTime, queueNumber, notes) in queueSpecs)
            {
                var exists = await db.Appointments.AnyAsync(a =>
                    a.DoctorId == mainDoctor.Id &&
                    a.AppointmentDate.Date == today &&
                    a.StartTime == startTime);

                if (!exists)
                {
                    db.Appointments.Add(new Appointment
                    {
                        PatientId = patient.Id,
                        DoctorId = mainDoctor.Id,
                        AppointmentDate = today,
                        StartTime = startTime,
                        EndTime = startTime.Add(TimeSpan.FromMinutes(20)),
                        Status = AppointmentStatus.Confirmed,
                        QueueNumber = queueNumber,
                        QueueStatus = QueueStatus.Waiting,
                        ConsultationFee = mainDoctor.ConsultationFee,
                        PaymentStatus = PaymentStatus.Paid,
                        IsPaid = true,
                        Notes = notes
                    });
                }
            }
            await db.SaveChangesAsync();

            // 6. Seed 1 Completed Past Visit + Medical Record + Review for Main Demo Patient
            const string seedPastNotes = "Annual preventive checkup";
            var pastDate = today.AddDays(-7);
            var pastStart = new TimeSpan(11, 0, 0);
            var pastAppointment = await db.Appointments.FirstOrDefaultAsync(a =>
                a.DoctorId == mainDoctor.Id &&
                a.PatientId == mainPatient.Id &&
                a.Status == AppointmentStatus.Completed &&
                a.Notes == seedPastNotes);

            if (pastAppointment == null)
            {
                pastAppointment = new Appointment
                {
                    PatientId = mainPatient.Id,
                    DoctorId = mainDoctor.Id,
                    AppointmentDate = pastDate,
                    StartTime = pastStart,
                    EndTime = pastStart.Add(TimeSpan.FromMinutes(20)),
                    Status = AppointmentStatus.Completed,
                    QueueNumber = 1,
                    QueueStatus = QueueStatus.Completed,
                    ConsultationFee = mainDoctor.ConsultationFee,
                    PaymentStatus = PaymentStatus.Paid,
                    IsPaid = true,
                    Notes = seedPastNotes
                };
                db.Appointments.Add(pastAppointment);
                await db.SaveChangesAsync();
            }

            var hasRecord = await db.MedicalRecords.AnyAsync(mr => mr.AppointmentId == pastAppointment.Id);
            if (!hasRecord)
            {
                var prescription = JsonSerializer.Serialize(new List<PrescribedMedicationDto>
                {
                    new()
                    {
                        Name = "Vitamin D3",
                        Category = "Supplement",
                        Dosage = "2000 IU once daily",
                        Duration = "30 days"
                    }
                });

                db.MedicalRecords.Add(new MedicalRecord
                {
                    PatientId = mainPatient.Id,
                    DoctorId = mainDoctor.Id,
                    AppointmentId = pastAppointment.Id,
                    Diagnosis = "Annual preventive cardiac checkup",
                    Symptoms = "Routine screening",
                    Prescription = prescription,
                    Instructions = "Maintain regular cardio exercise and annual lipid panel."
                });
                await db.SaveChangesAsync();
            }

            var hasReview = await db.Reviews.AnyAsync(r => r.AppointmentId == pastAppointment.Id);
            if (!hasReview)
            {
                db.Reviews.Add(new Review
                {
                    PatientId = mainPatient.Id,
                    DoctorId = mainDoctor.Id,
                    AppointmentId = pastAppointment.Id,
                    Rating = 5,
                    Comment = "Thorough examination and very clear explanation."
                });
                await db.SaveChangesAsync();
            }

            // 7. Seed Welcome Notification for Main Demo Patient
            var hasWelcome = await db.Notifications.AnyAsync(n =>
                n.UserId == mainPatient.UserId && n.Title == "Welcome to Medicare");
            if (!hasWelcome)
            {
                db.Notifications.Add(new Notification
                {
                    UserId = mainPatient.UserId,
                    Title = "Welcome to Medicare",
                    Message = "Your demo account is ready. Explore doctors and book an appointment today."
                });
                await db.SaveChangesAsync();
            }
        }

        private static async Task<Clinic> EnsureClinicAsync(ApplicationDbContext db, Clinic seed)
        {
            var existing = await db.Clinics.FirstOrDefaultAsync(c => c.Name == seed.Name);
            if (existing != null) return existing;

            db.Clinics.Add(seed);
            await db.SaveChangesAsync();
            return seed;
        }

        private static async Task<Doctor> EnsureDoctorAsync(
            ApplicationDbContext db,
            string phone,
            string fullName,
            string email,
            string specialization,
            string bio,
            int experienceYears,
            decimal fee,
            double rating,
            int ratingCount,
            Gender gender,
            int age,
            string passwordHash,
            Clinic clinic,
            int startHour,
            int endHour)
        {
            var user = await db.Users.FirstOrDefaultAsync(u => u.PhoneNumber == phone);
            if (user == null)
            {
                user = new User
                {
                    FullName = fullName,
                    PhoneNumber = phone,
                    Email = email,
                    PasswordHash = passwordHash,
                    Role = UserRole.Doctor,
                    Gender = gender,
                    Age = age,
                    IsApproved = true,
                    IsActive = true
                };
                db.Users.Add(user);
                await db.SaveChangesAsync();
            }

            var doctor = await db.Doctors.FirstOrDefaultAsync(d => d.UserId == user.Id);
            if (doctor == null)
            {
                doctor = new Doctor
                {
                    UserId = user.Id,
                    Specialization = specialization,
                    Bio = bio,
                    YearsOfExperience = experienceYears,
                    ConsultationFee = fee,
                    AverageRating = rating,
                    TotalReviews = ratingCount,
                    IsAvailable = true
                };
                db.Doctors.Add(doctor);
                await db.SaveChangesAsync();
            }

            var hasClinicLink = await db.DoctorClinics.AnyAsync(dc => dc.DoctorId == doctor.Id && dc.ClinicId == clinic.Id);
            if (!hasClinicLink)
            {
                db.DoctorClinics.Add(new DoctorClinic
                {
                    DoctorId = doctor.Id,
                    ClinicId = clinic.Id,
                    ConsultationFee = fee,
                    IsActive = true
                });
                await db.SaveChangesAsync();
            }

            foreach (DayOfWeek day in Enum.GetValues(typeof(DayOfWeek)))
            {
                var hasSchedule = await db.DoctorSchedules.AnyAsync(s =>
                    s.DoctorId == doctor.Id && s.ClinicId == clinic.Id && s.DayOfWeek == day);
                if (!hasSchedule)
                {
                    db.DoctorSchedules.Add(new DoctorSchedule
                    {
                        DoctorId = doctor.Id,
                        ClinicId = clinic.Id,
                        DayOfWeek = day,
                        StartTime = TimeSpan.FromHours(startHour),
                        EndTime = TimeSpan.FromHours(endHour),
                        SlotDurationMinutes = 20,
                        IsActive = true
                    });
                }
            }
            await db.SaveChangesAsync();

            return doctor;
        }

        private static async Task<Patient> EnsurePatientAsync(
            ApplicationDbContext db,
            string phone,
            string fullName,
            string email,
            Gender gender,
            int age,
            string? bloodType,
            string? allergies,
            string? chronicDiseases,
            string passwordHash)
        {
            var user = await db.Users.FirstOrDefaultAsync(u => u.PhoneNumber == phone);
            if (user == null)
            {
                user = new User
                {
                    FullName = fullName,
                    PhoneNumber = phone,
                    Email = email,
                    PasswordHash = passwordHash,
                    Role = UserRole.Patient,
                    Gender = gender,
                    Age = age,
                    IsApproved = true,
                    IsActive = true
                };
                db.Users.Add(user);
                await db.SaveChangesAsync();
            }

            var patient = await db.Patients.FirstOrDefaultAsync(p => p.UserId == user.Id);
            if (patient == null)
            {
                patient = new Patient
                {
                    UserId = user.Id,
                    BloodType = bloodType,
                    Allergies = allergies,
                    ChronicDiseases = chronicDiseases
                };
                db.Patients.Add(patient);
                await db.SaveChangesAsync();
            }

            return patient;
        }
    }
}
