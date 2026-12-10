"use client";

import { Heart } from "lucide-react";
import Link from "next/link";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/feedback/page-states";
import { buttonVariants } from "@/components/ui/button";
import { DoctorCard } from "@/features/doctors/components/doctor-card";
import { isApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useFavoriteDoctors } from "../api";

export function FavoritesGrid() {
  const { data, isLoading, isError, error, refetch } = useFavoriteDoctors();

  if (isLoading) return <LoadingState rows={2} label="Loading favorites" />;
  if (isError) {
    return (
      <ErrorState
        message={
          isApiError(error) ? error.message : "Could not load favorites."
        }
        onRetry={() => refetch()}
      />
    );
  }

  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon={<Heart className="h-6 w-6" />}
        title="No favorite doctors yet"
        description="Tap the heart icon on any doctor card to save them here for quick booking."
        action={
          <Link
            href="/doctors"
            className={cn(
              buttonVariants({ size: "sm" }),
              "bg-teal-600 text-white hover:bg-teal-700"
            )}
          >
            Browse doctors
          </Link>
        }
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {data.map((doc) => (
        <DoctorCard
          key={doc.id}
          doctor={{ ...doc, isFavorited: true }}
          canFavorite
        />
      ))}
    </div>
  );
}
