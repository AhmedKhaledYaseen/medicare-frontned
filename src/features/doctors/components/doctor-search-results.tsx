"use client";

import { ChevronLeft, ChevronRight, Stethoscope } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/feedback/page-states";
import { Button } from "@/components/ui/button";
import { isApiError } from "@/lib/api/errors";
import type { DoctorListItemDto, PaginationMeta } from "@/lib/api/types";
import {
  buildDoctorQueryString,
  useDoctorsQuery,
  type DoctorFilterParams,
} from "../api";
import { DoctorCard } from "./doctor-card";
import { DoctorFilters } from "./doctor-filters";

export function DoctorSearchResults({
  initialFilters,
  initialDoctors,
  initialPagination,
  specializations,
  canFavorite,
}: {
  initialFilters: DoctorFilterParams;
  initialDoctors: DoctorListItemDto[];
  initialPagination: PaginationMeta;
  specializations: string[];
  canFavorite: boolean;
}) {
  const router = useRouter();
  const { data, isLoading, isError, error, refetch } = useDoctorsQuery(
    initialFilters,
    { items: initialDoctors, pagination: initialPagination }
  );

  function navigateWithFilters(next: DoctorFilterParams) {
    router.push(`/doctors${buildDoctorQueryString(next)}`);
  }

  const items = data?.items ?? [];
  const pagination = data?.pagination ?? initialPagination;

  return (
    <div className="space-y-6">
      <DoctorFilters
        key={buildDoctorQueryString(initialFilters)}
        initialFilters={initialFilters}
        specializations={specializations}
        onApply={navigateWithFilters}
      />

      {isLoading ? (
        <LoadingState rows={3} label="Searching doctors" />
      ) : isError ? (
        <ErrorState
          message={
            isApiError(error) ? error.message : "Could not load doctors."
          }
          onRetry={() => refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Stethoscope className="h-6 w-6" />}
          title="No matching doctors"
          description="Try clearing some filters or picking another specialization."
          action={
            <Button
              type="button"
              variant="outline"
              onClick={() => navigateWithFilters({ page: 1 })}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>
              Showing {items.length} of {pagination.totalCount} doctors
            </span>
            <span>
              Page {pagination.page} of {Math.max(pagination.totalPages, 1)}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((doc) => (
              <DoctorCard
                key={doc.id}
                doctor={doc}
                canFavorite={canFavorite}
              />
            ))}
          </div>

          {pagination.totalPages > 1 ? (
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() =>
                  navigateWithFilters({
                    ...initialFilters,
                    page: pagination.page - 1,
                  })
                }
                className="gap-1"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() =>
                  navigateWithFilters({
                    ...initialFilters,
                    page: pagination.page + 1,
                  })
                }
                className="gap-1"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
