import { cookies } from "next/headers";
import { PatientDashboardView } from "@/features/appointments/components/patient-dashboard-view";
import { readSessionFromCookies } from "@/lib/server/session";

export default async function PatientDashboardPage() {
  const cookieStore = await cookies();
  const user = readSessionFromCookies(cookieStore);

  return <PatientDashboardView fullName={user?.fullName ?? "Patient"} />;
}
