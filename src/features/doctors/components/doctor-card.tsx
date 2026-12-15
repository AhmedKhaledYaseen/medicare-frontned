"use client";

import { Heart, MapPin, Star } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { isApiError } from "@/lib/api/errors";
import type { DoctorListItemDto } from "@/lib/api/types";
import { formatMoney } from "@/lib/format/money";
import { cn } from "@/lib/utils";
import { useToggleFavoriteMutation } from "../api";

function getInitials(name: string): string {
  return name
    .replace(/^Dr\.?\s+/i, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function DoctorCard({
  doctor,
  canFavorite = false,
}: {
  doctor: DoctorListItemDto;
  canFavorite?: boolean;
}) {
  const [override, setOverride] = useState<{
    propValue: boolean;
    nextValue: boolean;
  } | null>(null);
  const favorited =
    override && override.propValue === doctor.isFavorited
      ? override.nextValue
      : doctor.isFavorited;
  const toggleFav = useToggleFavoriteMutation();

  function handleToggleFavorite() {
    toggleFav.mutate(doctor.id, {
      onSuccess: (nextState) => {
        setOverride({ propValue: doctor.isFavorited, nextValue: nextState });
        toast.success(
          nextState ? "Added to favorites" : "Removed from favorites"
        );
      },
      onError: (err) => {
        toast.error(
          isApiError(err) ? err.message : "Could not update favorites."
        );
      },
    });
  }

  return (
    <Card className="border-slate-200 bg-white transition-shadow hover:shadow-md">
      <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar className="h-12 w-12 shrink-0 border border-slate-200">
                {doctor.profileImageUrl ? (
                  <AvatarImage
                    src={doctor.profileImageUrl}
                    alt={doctor.fullName}
                  />
                ) : null}
                <AvatarFallback className="bg-teal-50 text-teal-800 font-semibold">
                  {getInitials(doctor.fullName)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <h3 className="truncate font-semibold text-slate-900">
                  <Link
                    href={`/doctors/${doctor.id}`}
                    className="hover:text-teal-700 hover:underline"
                  >
                    {doctor.fullName}
                  </Link>
                </h3>
                <p className="text-sm text-teal-700">{doctor.specialization}</p>
              </div>
            </div>

            {canFavorite ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={
                  favorited
                    ? `Remove ${doctor.fullName} from favorites`
                    : `Add ${doctor.fullName} to favorites`
                }
                disabled={toggleFav.isPending}
                onClick={handleToggleFavorite}
              >
                <Heart
                  className={cn(
                    "h-4 w-4",
                    favorited
                      ? "fill-rose-500 text-rose-500"
                      : "text-slate-400"
                  )}
                />
              </Button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge variant="secondary" className="gap-1">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {(doctor.averageRating ?? 0).toFixed(1)} ({doctor.totalReviews ?? 0})
            </Badge>
            <Badge
              variant={doctor.isAvailable ? "outline" : "secondary"}
              className={
                doctor.isAvailable
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : ""
              }
            >
              {doctor.isAvailable ? "Accepting bookings" : "Unavailable"}
            </Badge>
            {typeof doctor.distanceKm === "number" ? (
              <Badge variant="outline">
                {doctor.distanceKm.toFixed(1)} km away
              </Badge>
            ) : null}
          </div>

          {doctor.clinicName ? (
            <p className="flex items-center gap-1.5 text-xs text-slate-600">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="truncate">
                {doctor.clinicName}
                {doctor.clinicArea ? ` · ${doctor.clinicArea}` : ""}
              </span>
            </p>
          ) : null}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-3">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-slate-500">
              Consultation
            </p>
            <p className="text-sm font-semibold text-slate-900">
              {formatMoney(doctor.consultationFee)}
            </p>
          </div>
          <Link
            href={`/doctors/${doctor.id}`}
            className={cn(
              buttonVariants({ size: "sm" }),
              "bg-teal-600 text-white hover:bg-teal-700"
            )}
          >
            View &amp; Book
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
