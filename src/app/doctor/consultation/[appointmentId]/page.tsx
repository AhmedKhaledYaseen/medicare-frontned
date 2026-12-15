import { notFound } from "next/navigation";
import { ConsultationWorkspace } from "@/features/consultation/components/consultation-workspace";
import { parsePositiveId } from "@/lib/format/ids";

export default async function DoctorConsultationPage({
  params,
}: {
  params: Promise<{ appointmentId: string }>;
}) {
  const { appointmentId } = await params;
  const id = parsePositiveId(appointmentId);
  if (id === null) notFound();

  return <ConsultationWorkspace appointmentId={id} />;
}
