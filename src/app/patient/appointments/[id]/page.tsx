import { notFound } from "next/navigation";
import { AppointmentDetailView } from "@/features/appointments/components/appointment-detail-view";
import { parsePositiveId } from "@/lib/format/ids";

export default async function PatientAppointmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const appointmentId = parsePositiveId(id);
  if (appointmentId === null) notFound();

  return <AppointmentDetailView id={appointmentId} />;
}
