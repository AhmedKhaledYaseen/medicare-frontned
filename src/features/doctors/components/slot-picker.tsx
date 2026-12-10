"use client";

import { Calendar, Clock } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/feedback/page-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isApiError } from "@/lib/api/errors";
import {
  formatClinicDateParam,
  formatSlotTime,
  isPastSlotToday,
} from "@/lib/format/dates";
import { cn } from "@/lib/utils";
import { useAvailableSlotsQuery } from "../api";

export function SlotPicker({
  doctorId,
  selectedDate,
  selectedSlot,
  onDateChange,
  onSelectSlot,
}: {
  doctorId: number;
  selectedDate: string;
  selectedSlot: string | null;
  onDateChange: (nextDate: string) => void;
  onSelectSlot: (slotTime: string) => void;
}) {
  const minDate = formatClinicDateParam(new Date());
  const { data, isLoading, isError, error, refetch } = useAvailableSlotsQuery(
    doctorId,
    selectedDate
  );

  return (
    <div className="space-y-4">
      <div className="space-y-1.5 max-w-xs">
        <Label htmlFor={`slot-date-${doctorId}`} className="flex items-center gap-1.5">
          <Calendar className="h-4 w-4 text-teal-700" />
          Appointment Date
        </Label>
        <Input
          id={`slot-date-${doctorId}`}
          type="date"
          min={minDate}
          value={selectedDate}
          onChange={(e) => onDateChange(e.target.value)}
        />
      </div>

      {isLoading ? (
        <LoadingState rows={2} label="Loading available time slots" />
      ) : isError ? (
        <ErrorState
          message={
            isApiError(error) ? error.message : "Could not load time slots."
          }
          onRetry={() => refetch()}
        />
      ) : !data || data.length === 0 ? (
        <EmptyState
          icon={<Clock className="h-6 w-6" />}
          title="No working hours on this date"
          description="Try picking another day on the doctor's weekly schedule."
        />
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
          {data.map((slot) => {
            const isSelected = selectedSlot === slot.time;
            const pastToday =
              slot.isAvailable && isPastSlotToday(selectedDate, slot.time);

            return (
              <Button
                key={slot.time}
                type="button"
                variant={isSelected ? "default" : "outline"}
                disabled={!slot.isAvailable}
                onClick={() => onSelectSlot(slot.time)}
                className={cn(
                  "h-auto flex-col items-center justify-center py-2.5 px-3 gap-1",
                  isSelected && "bg-teal-600 text-white hover:bg-teal-700",
                  !slot.isAvailable && "opacity-45 line-through"
                )}
              >
                <span className="text-sm font-medium">
                  {formatSlotTime(slot.time)}
                </span>
                {pastToday ? (
                  <Badge
                    variant="secondary"
                    className={cn(
                      "text-[10px] px-1.5 py-0",
                      isSelected
                        ? "bg-teal-700 text-white"
                        : "bg-amber-50 text-amber-800 border-amber-200"
                    )}
                  >
                    Earlier today
                  </Badge>
                ) : null}
              </Button>
            );
          })}
        </div>
      )}
    </div>
  );
}
