import { notFound } from "next/navigation";
import { PatientHistoryView } from "@/features/consultation/components/patient-history-view";
import { parsePositiveId } from "@/lib/format/ids";

export default async function DoctorPatientHistoryPage({
  params,
}: {
  params: Promise<{ patientId: string }>;
}) {
  const { patientId } = await params;
  const id = parsePositiveId(patientId);
  if (id === null) notFound();

  return <PatientHistoryView patientId={id} />;
}
