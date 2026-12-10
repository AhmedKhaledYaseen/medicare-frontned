import { NotificationsList } from "@/features/notifications/components/notifications-list";

export default function PatientNotificationsPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Notifications</h1>
        <p className="text-sm text-slate-600">
          Appointment confirmations, queue alerts, and consultation updates.
        </p>
      </div>
      <NotificationsList />
    </div>
  );
}
