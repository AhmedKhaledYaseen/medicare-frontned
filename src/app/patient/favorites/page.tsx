import { FavoritesGrid } from "@/features/favorites/components/favorites-grid";

export default function PatientFavoritesPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Favorite Doctors
        </h1>
        <p className="text-sm text-slate-600">
          Quick access to specialists you saved.
        </p>
      </div>
      <FavoritesGrid />
    </div>
  );
}
