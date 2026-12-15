"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Star } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { isApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useCreateReviewMutation } from "../api";
import { reviewSchema, type ReviewFormValues } from "../schemas";

export function ReviewForm({
  doctorId,
  appointmentId,
}: {
  doctorId: number;
  appointmentId: number;
}) {
  const [submitted, setSubmitted] = useState(false);
  const mutation = useCreateReviewMutation(doctorId);

  const form = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 5, comment: "" },
  });

  const currentRating = useWatch({ control: form.control, name: "rating" });

  if (submitted) {
    return (
      <Card className="border-emerald-200 bg-emerald-50/40">
        <CardContent className="p-5 text-sm font-medium text-emerald-900">
          Thank you! Your review has been published.
        </CardContent>
      </Card>
    );
  }

  function onSubmit(values: ReviewFormValues) {
    mutation.mutate(
      {
        doctorId,
        appointmentId,
        rating: values.rating,
        comment: values.comment?.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.success("Review submitted");
          setSubmitted(true);
        },
        onError: (err) => {
          toast.error(
            isApiError(err) ? err.message : "Could not submit review."
          );
        },
      }
    );
  }

  return (
    <Card className="border-slate-200 bg-white">
      <CardHeader>
        <CardTitle className="text-lg">Rate Your Visit</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Rating</Label>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={`Rate ${star} stars`}
                  onClick={() => form.setValue("rating", star)}
                  className="rounded p-1 hover:bg-slate-100"
                >
                  <Star
                    className={cn(
                      "h-6 w-6",
                      star <= currentRating
                        ? "fill-amber-400 text-amber-400"
                        : "text-slate-300"
                    )}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="review-comment">Comment (optional)</Label>
            <Textarea
              id="review-comment"
              rows={3}
              placeholder="Share your experience with this doctor"
              {...form.register("comment")}
            />
            {form.formState.errors.comment ? (
              <p className="text-xs text-red-600">
                {form.formState.errors.comment.message}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            disabled={mutation.isPending}
            className="bg-teal-600 text-white hover:bg-teal-700"
          >
            {mutation.isPending ? "Submitting..." : "Submit Review"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
