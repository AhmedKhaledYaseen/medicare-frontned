import { notFound } from "next/navigation";
import { AppointmentDetailView } from "@/features/appointments/components/appointment-detail-view";

export default async function PatientAppointmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const appointmentId = Number.parseInt(id, 10);
  if (Number.isNaN(appointmentId)) notFound();

  return <AppointmentDetailView id={appointmentId} />;
}
