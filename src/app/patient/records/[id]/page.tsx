import { notFound } from "next/navigation";
import { RecordDetailView } from "@/features/records/components/record-detail";

export default async function PatientRecordDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const recordId = Number.parseInt(id, 10);
  if (Number.isNaN(recordId)) notFound();

  return <RecordDetailView id={recordId} />;
}
