import { DoctorProfileForm } from "@/features/profile/components/doctor-profile-form";

export default function DoctorProfilePage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Profile &amp; Clinic QR
        </h1>
        <p className="text-sm text-slate-600">
          Update your clinical bio, consultation fee, photo, and clinic QR key.
        </p>
      </div>
      <DoctorProfileForm />
    </div>
  );
}
