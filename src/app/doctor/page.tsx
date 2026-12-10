import { cookies } from "next/headers";
import { DashboardStats } from "@/features/doctor-dashboard/components/dashboard-stats";
import { readSessionFromCookies } from "@/lib/server/session";

export default async function DoctorDashboardPage() {
  const cookieStore = await cookies();
  const user = readSessionFromCookies(cookieStore);

  return <DashboardStats fullName={user?.fullName ?? "Doctor"} />;
}
