import { notFound } from "next/navigation";
import { ConsultationWorkspace } from "@/features/consultation/components/consultation-workspace";

export default async function DoctorConsultationPage({
  params,
}: {
  params: Promise<{ appointmentId: string }>;
}) {
  const { appointmentId } = await params;
  const id = Number.parseInt(appointmentId, 10);
  if (Number.isNaN(id)) notFound();

  return <ConsultationWorkspace appointmentId={id} />;
}
