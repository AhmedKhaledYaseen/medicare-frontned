import { notFound } from "next/navigation";
import { PatientHistoryView } from "@/features/consultation/components/patient-history-view";

export default async function DoctorPatientHistoryPage({
  params,
}: {
  params: Promise<{ patientId: string }>;
}) {
  const { patientId } = await params;
  const id = Number.parseInt(patientId, 10);
  if (Number.isNaN(id)) notFound();

  return <PatientHistoryView patientId={id} />;
}
