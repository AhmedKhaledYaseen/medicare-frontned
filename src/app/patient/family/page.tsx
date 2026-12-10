import { FamilyManager } from "@/features/family/components/family-manager";

export default function PatientFamilyPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Family Members
        </h1>
        <p className="text-sm text-slate-600">
          Manage dependents so you can book clinic slots on their behalf.
        </p>
      </div>
      <FamilyManager />
    </div>
  );
}
