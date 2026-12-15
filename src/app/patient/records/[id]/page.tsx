import { notFound } from "next/navigation";
import { RecordDetailView } from "@/features/records/components/record-detail";
import { parsePositiveId } from "@/lib/format/ids";

export default async function PatientRecordDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const recordId = parsePositiveId(id);
  if (recordId === null) notFound();

  return <RecordDetailView id={recordId} />;
}
