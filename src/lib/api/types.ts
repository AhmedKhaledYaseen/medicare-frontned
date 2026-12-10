export type UserRole = "Patient" | "Doctor" | "ClinicAdmin" | "Admin";

export type Gender = "Male" | "Female";

export type AppointmentStatus =
  | "Pending"
  | "Confirmed"
  | "InProgress"
  | "Completed"
  | "Cancelled"
  | "NoShow";

export type QueueStatus =
  | "Waiting"
  | "InConsultation"
  | "Completed"
  | "Refunded";

export type RefundStatus = "None" | "Pending" | "Processed";

export type PaymentMethod = "Cash" | "Online";

export type PaymentStatus = "Pending" | "Paid" | "Refunded";

export type RelationType = "Parent" | "Child" | "Spouse" | "Sibling" | "Other";

export type DayOfWeek =
  | "Sunday"
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday";

export interface ApiResponse<T> {
  isSuccess: boolean;
  message: string;
  data: T | null;
  errors?: string[] | null;
  statusCode?: number;
}

export interface PaginationMeta {
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface SessionUser {
  userId: number;
  fullName: string;
  role: UserRole;
  profileId: number | null;
}

export interface LoginDto {
  phone: string;
  password: string;
}

export interface RegisterPatientDto {
  name: string;
  phone: string;
  age: number;
  password: string;
  confirmPassword: string;
  email?: string;
  gender?: Gender;
}

export interface AuthResponseDto {
  userId: number;
  fullName: string;
  phone: string;
  role: UserRole;
  token: string;
  tokenExpiration: string;
  refreshToken: string;
  refreshTokenExpiration: string;
  profileId: number | null;
  pendingApproval: boolean;
}

export interface DoctorListItemDto {
  id: number;
  fullName: string;
  specialization: string;
  profileImageUrl: string | null;
  consultationFee: number;
  averageRating: number;
  totalReviews: number;
  isAvailable: boolean;
  clinicName: string | null;
  clinicArea: string | null;
  isFavorited: boolean;
  latitude: number | null;
  longitude: number | null;
  distanceKm: number | null;
}

export interface DoctorProfileDto {
  id: number;
  userId: number;
  fullName: string;
  phoneNumber: string;
  email?: string | null;
  profileImageUrl?: string | null;
  specialization: string;
  licenseNumber?: string | null;
  licenseImageUrl?: string | null;
  yearsOfExperience: number;
  bio?: string | null;
  consultationFee: number;
  averageRating: number;
  totalReviews: number;
  isAvailable: boolean;
  clinicId?: number | null;
  clinicName?: string | null;
  clinicLatitude?: number | null;
  clinicLongitude?: number | null;
  degree?: string | null;
  university?: string | null;
  subSpecialty?: string | null;
  graduationYear?: number | null;
  boardCertification?: string | null;
  languages: string[];
  associatedClinics: string[];
  qrCodeKey?: string | null;
  totalPatients: number;
}

export interface UpdateDoctorProfileDto {
  fullName?: string;
  phoneNumber?: string;
  email?: string;
  specialization?: string;
  yearsOfExperience?: number;
  bio?: string;
  consultationFee?: number;
  isAvailable?: boolean;
  profileImageUrl?: string;
  degree?: string;
  university?: string;
  subSpecialty?: string;
  graduationYear?: number;
  boardCertification?: string;
  languages?: string[];
}

export interface DoctorScheduleDto {
  id: number;
  doctorId: number;
  dayOfWeek: DayOfWeek;
  dayName: string;
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  maxPatients: number;
  isActive: boolean;
}

export interface AvailableSlotDto {
  date: string;
  time: string;
  isAvailable: boolean;
}

export interface CreateAppointmentDto {
  doctorId: number;
  appointmentDate: string;
  startTime: string;
  notes?: string;
  familyMemberId?: number;
}

export interface AppointmentDto {
  id: number;
  patientId: number | null;
  patientName: string;
  familyMemberId: number | null;
  familyMemberName: string | null;
  offlinePatientPhone: string | null;
  doctorId: number;
  doctorName: string;
  specialization: string;
  appointmentDate: string;
  startTime: string;
  endTime: string | null;
  status: AppointmentStatus;
  statusText: string;
  queueNumber: number | null;
  queueStatus: QueueStatus | null;
  refundStatus: RefundStatus;
  refundStatusText: string;
  notes: string | null;
  cancellationReason: string | null;
  doctorProfileImageUrl: string | null;
  patientProfileImageUrl: string | null;
  clinicId: number | null;
  clinicName: string | null;
  clinicAddress: string | null;
  currentServingNumber: number | null;
  isEmergency: boolean;
  chiefComplaint: string | null;
  isPaid: boolean;
  paymentStatus: PaymentStatus;
  paymentStatusText: string;
  consultationFee: number;
  paymentMethod: PaymentMethod;
  paymentMethodText: string;
  offlinePatientAge: number | null;
  offlinePatientGender: Gender | null;
  createdAt: string;
}

export interface CancelAppointmentDto {
  reason: string;
}

export interface RescheduleAppointmentDto {
  appointmentDate: string;
  startTime: string;
}

export interface UpdateAppointmentStatusDto {
  status: AppointmentStatus;
}

export interface LiveQueueTrackerDto {
  appointmentId: number;
  myQueueNumber: number;
  currentServingNumber: number;
  patientsAheadOfMe: number;
  estimatedWaitTimeMinutes: number;
  myQueueStatus: QueueStatus | null;
  doctorName: string;
}

export interface PatientProfileDto {
  id: number;
  userId: number;
  fullName: string;
  phoneNumber: string;
  email?: string | null;
  gender?: Gender | null;
  age?: number | null;
  dateOfBirth?: string | null;
  profileImageUrl?: string | null;
  address?: string | null;
  bloodType?: string | null;
  allergies?: string | null;
  chronicDiseases?: string | null;
}

export interface UpdatePatientProfileDto {
  fullName?: string;
  phoneNumber?: string;
  email?: string;
  gender?: Gender;
  age?: number;
  dateOfBirth?: string;
  address?: string;
  bloodType?: string;
  allergies?: string;
  chronicDiseases?: string;
  profileImageUrl?: string;
}

export interface FamilyMemberDto {
  id: number;
  patientId: number;
  name: string;
  relation: RelationType;
  age: number;
  gender: Gender;
  bloodType: string | null;
  medicalHistory: string | null;
  allergies: string | null;
  chronicDiseases: string | null;
}

export interface CreateFamilyMemberDto {
  name: string;
  relation: RelationType;
  age: number;
  gender: Gender;
  bloodType?: string;
  medicalHistory?: string;
  allergies?: string;
  chronicDiseases?: string;
}

export interface PrescribedMedicationDto {
  name: string;
  category: string;
  dosage: string;
  duration: string;
}

export interface MedicalRecordDto {
  id: number;
  patientId: number;
  patientName: string;
  doctorId: number;
  doctorName: string;
  doctorSpecialization: string;
  doctorProfileImageUrl: string;
  appointmentId?: number | null;
  diagnosis: string;
  prescription?: string | null;
  instructions?: string | null;
  familyMemberId?: number | null;
  familyMemberName?: string | null;
  treatmentPlan?: string | null;
  notes?: string | null;
  symptoms?: string | null;
  subjective?: string | null;
  objective?: string | null;
  assessment?: string | null;
  plan?: string | null;
  bloodPressure?: string | null;
  heartRate?: string | null;
  weight?: string | null;
  medications?: PrescribedMedicationDto[] | null;
  observations?: string | null;
  recommendedCare?: string[] | null;
  visitDate: string;
  createdAt: string;
}

export interface CompleteConsultationDto {
  diagnosis: string;
  medications?: PrescribedMedicationDto[];
  instructions?: string;
}

export interface ConsultationPatientDto {
  patientId: number | null;
  familyMemberId: number | null;
  fullName: string;
  profileImageUrl: string | null;
  age: number;
  gender: string | null;
  bloodType: string | null;
  chronicConditions: string[];
  allergies: string[];
  isFamilyMember: boolean;
}

export interface PreviousVisitDto {
  appointmentId: number;
  visitDate: string;
  doctorName: string;
  diagnosis: string | null;
  chiefComplaint: string | null;
}

export interface ConsultationScreenDto {
  appointment: AppointmentDto;
  patient: ConsultationPatientDto;
  medicalHistory: MedicalRecordDto[];
  previousVisits: PreviousVisitDto[];
  previousDiagnoses: string[];
  previousPrescriptions: PrescribedMedicationDto[];
}

export interface PatientHistoryDto {
  patientId: number;
  fullName: string;
  profileImageUrl: string | null;
  age: number;
  gender: string | null;
  bloodType: string | null;
  chronicConditions: string[];
  currentMedications: string[];
  pastRecords: MedicalRecordDto[];
}

export interface DoctorDashboardDto {
  totalAppointments: number;
  newPatientsCount: number;
  followUpsCount: number;
  walkInsCount: number;
  onlineCount: number;
  todayEarnings: number;
  waitingCount: number;
  withDoctorCount: number;
  completedCount: number;
}

export interface ReviewDto {
  id: number;
  patientId: number;
  patientName: string;
  doctorId: number;
  doctorName: string;
  appointmentId?: number | null;
  rating: number;
  comment?: string | null;
  createdAt: string;
}

export interface CreateReviewDto {
  doctorId: number;
  appointmentId?: number;
  rating: number;
  comment?: string;
}

export interface NotificationDto {
  id: number;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationUnreadCountDto {
  unreadCount: number;
}

export interface UploadResultDto {
  url: string;
}

export type QrCodeResponse = string;
