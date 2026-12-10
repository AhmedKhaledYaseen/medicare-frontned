import { cookies } from "next/headers";
import { RecordsListView } from "@/features/records/components/records-list-view";
import { readSessionFromCookies } from "@/lib/server/session";

export default async function PatientRecordsPage() {
  const cookieStore = await cookies();
  const user = readSessionFromCookies(cookieStore);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Medical Records
        </h1>
        <p className="text-sm text-slate-600">
          Diagnoses, prescriptions, and visit instructions from your doctors.
        </p>
      </div>
      <RecordsListView patientId={user?.profileId ?? null} />
    </div>
  );
}
