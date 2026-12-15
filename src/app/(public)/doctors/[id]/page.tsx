import { ArrowLeft } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DoctorProfileView } from "@/features/doctors/components/doctor-profile-view";
import type {
  DoctorProfileDto,
  DoctorScheduleDto,
  ReviewDto,
} from "@/lib/api/types";
import { parsePositiveId } from "@/lib/format/ids";
import { backendFetch } from "@/lib/server/backend";
import { readSessionFromCookies } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function DoctorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const doctorId = parsePositiveId(id);
  if (doctorId === null) notFound();

  const cookieStore = await cookies();
  const sessionUser = readSessionFromCookies(cookieStore);

  const [docRes, schedRes, revRes] = await Promise.all([
    backendFetch<DoctorProfileDto>(`/api/doctor/${doctorId}`),
    backendFetch<DoctorScheduleDto[]>(`/api/doctor/${doctorId}/schedules`),
    backendFetch<ReviewDto[]>(`/api/review/doctor/${doctorId}`),
  ]);

  if (!docRes.ok || !docRes.body?.data) {
    notFound();
  }

  const schedules =
    schedRes.ok && schedRes.body?.data ? schedRes.body.data : [];
  const reviews = revRes.ok && revRes.body?.data ? revRes.body.data : [];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <Link
        href="/doctors"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to doctors
      </Link>

      <DoctorProfileView
        doctor={docRes.body.data}
        schedules={schedules}
        initialReviews={reviews}
        sessionUser={sessionUser}
      />
    </div>
  );
}
