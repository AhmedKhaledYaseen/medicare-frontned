"use client";

import { LocateFixed, Search, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { DoctorFilterParams } from "../api";

export function DoctorFilters({
  initialFilters,
  specializations,
  onApply,
}: {
  initialFilters: DoctorFilterParams;
  specializations: string[];
  onApply: (filters: DoctorFilterParams) => void;
}) {
  const [search, setSearch] = useState(initialFilters.search ?? "");
  const [specialization, setSpecialization] = useState(
    initialFilters.specialization ?? ""
  );
  const [government, setGovernment] = useState(initialFilters.government ?? "");
  const [area, setArea] = useState(initialFilters.area ?? "");
  const [gender, setGender] = useState(initialFilters.gender ?? "");
  const [minFee, setMinFee] = useState(initialFilters.minFee ?? "");
  const [maxFee, setMaxFee] = useState(initialFilters.maxFee ?? "");
  const [minRating, setMinRating] = useState(initialFilters.minRating ?? "");
  const [coords, setCoords] = useState<{ lat: string; lng: string } | null>(
    initialFilters.userLat && initialFilters.userLng
      ? { lat: initialFilters.userLat, lng: initialFilters.userLng }
      : null
  );

  function submitFilters(nextCoords = coords) {
    onApply({
      search: search.trim() || undefined,
      specialization: specialization || undefined,
      government: government.trim() || undefined,
      area: area.trim() || undefined,
      gender: gender || undefined,
      minFee: minFee.trim() || undefined,
      maxFee: maxFee.trim() || undefined,
      minRating: minRating || undefined,
      userLat: nextCoords?.lat,
      userLng: nextCoords?.lng,
      page: 1,
    });
  }

  function handleNearMe() {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          lat: pos.coords.latitude.toFixed(6),
          lng: pos.coords.longitude.toFixed(6),
        };
        setCoords(next);
        submitFilters(next);
      },
      () => {
        toast.error("Location access denied. Filter by area instead.");
      }
    );
  }

  function handleReset() {
    setSearch("");
    setSpecialization("");
    setGovernment("");
    setArea("");
    setGender("");
    setMinFee("");
    setMaxFee("");
    setMinRating("");
    setCoords(null);
    onApply({ page: 1 });
  }

  return (
    <Card className="border-slate-200 bg-white">
      <CardContent className="p-4 sm:p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitFilters();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <Label htmlFor="filter-search">Search name or specialty</Label>
              <Input
                id="filter-search"
                placeholder="e.g. Karim, Cardiology"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="filter-spec">Specialization</Label>
              <select
                id="filter-spec"
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <option value="">All specializations</option>
                {specializations.map((spec) => (
                  <option key={spec} value={spec}>
                    {spec}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="filter-gov">Governorate</Label>
              <Input
                id="filter-gov"
                placeholder="e.g. Cairo"
                value={government}
                onChange={(e) => setGovernment(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="filter-area">Area</Label>
              <Input
                id="filter-area"
                placeholder="e.g. Nasr City"
                value={area}
                onChange={(e) => setArea(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="space-y-1">
              <Label htmlFor="filter-gender">Gender</Label>
              <select
                id="filter-gender"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <option value="">Any</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="filter-min-fee">Min Fee (EGP)</Label>
              <Input
                id="filter-min-fee"
                type="number"
                min={0}
                value={minFee}
                onChange={(e) => setMinFee(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="filter-max-fee">Max Fee (EGP)</Label>
              <Input
                id="filter-max-fee"
                type="number"
                min={0}
                value={maxFee}
                onChange={(e) => setMaxFee(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="filter-rating">Min Rating</Label>
              <select
                id="filter-rating"
                value={minRating}
                onChange={(e) => setMinRating(e.target.value)}
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <option value="">Any rating</option>
                <option value="4.5">4.5+</option>
                <option value="4">4.0+</option>
                <option value="3">3.0+</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="submit"
                size="sm"
                className="gap-1.5 bg-teal-600 text-white hover:bg-teal-700"
              >
                <Search className="h-4 w-4" />
                Apply filters
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleNearMe}
                className="gap-1.5"
              >
                <LocateFixed className="h-4 w-4" />
                {coords ? "Near me (active)" : "Near me"}
              </Button>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="gap-1 text-slate-600"
            >
              <X className="h-4 w-4" />
              Reset
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
