import { PatientProfileForm } from "@/features/profile/components/patient-profile-form";

export default function PatientProfilePage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">My Profile</h1>
        <p className="text-sm text-slate-600">
          Keep your contact details, blood type, allergies, and photo up to date.
        </p>
      </div>
      <PatientProfileForm />
    </div>
  );
}
