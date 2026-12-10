"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { isApiError } from "@/lib/api/errors";
import { useCompleteConsultationMutation } from "../api";
import {
  completeConsultationSchema,
  type CompleteConsultationFormValues,
} from "../schemas";

export function MedicationsEditor({
  appointmentId,
}: {
  appointmentId: number;
}) {
  const router = useRouter();
  const completeMutation = useCompleteConsultationMutation(appointmentId);

  const form = useForm<CompleteConsultationFormValues>({
    resolver: zodResolver(completeConsultationSchema),
    defaultValues: {
      diagnosis: "",
      medications: [],
      instructions: "",
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "medications",
  });

  function onSubmit(values: CompleteConsultationFormValues) {
    completeMutation.mutate(
      {
        diagnosis: values.diagnosis,
        medications: values.medications,
        instructions: values.instructions?.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.success("Consultation completed and medical record saved");
          router.push("/doctor/queue");
        },
        onError: (err) => {
          toast.error(
            isApiError(err) ? err.message : "Could not complete consultation."
          );
        },
      }
    );
  }

  return (
    <Card className="border-slate-200 bg-white">
      <CardHeader>
        <CardTitle className="text-lg">Diagnosis &amp; Prescription</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="consult-diagnosis">Diagnosis</Label>
            <Textarea
              id="consult-diagnosis"
              rows={3}
              placeholder="Primary clinical diagnosis"
              {...form.register("diagnosis")}
            />
            {form.formState.errors.diagnosis ? (
              <p className="text-xs text-red-600">
                {form.formState.errors.diagnosis.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Medications</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  append({ name: "", category: "", dosage: "", duration: "" })
                }
                className="gap-1.5"
              >
                <Plus className="h-4 w-4" />
                Add Medication
              </Button>
            </div>

            {fields.length === 0 ? (
              <p className="text-xs text-slate-500">
                No medications added. Click &ldquo;Add Medication&rdquo; to prescribe.
              </p>
            ) : (
              <div className="space-y-3">
                {fields.map((field, index) => {
                  const rowErrors = form.formState.errors.medications?.[index];
                  return (
                    <div
                      key={field.id}
                      className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-600">
                          Medication #{index + 1}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Remove medication ${index + 1}`}
                          onClick={() => remove(index)}
                          className="h-7 px-2 text-slate-500 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div className="space-y-1">
                          <Label htmlFor={`med-name-${index}`}>
                            Medication Name
                          </Label>
                          <Input
                            id={`med-name-${index}`}
                            placeholder="Amoxicillin"
                            {...form.register(`medications.${index}.name`)}
                          />
                          {rowErrors?.name ? (
                            <p className="text-xs text-red-600">
                              {rowErrors.name.message}
                            </p>
                          ) : null}
                        </div>

                        <div className="space-y-1">
                          <Label htmlFor={`med-cat-${index}`}>Category</Label>
                          <Input
                            id={`med-cat-${index}`}
                            placeholder="Antibiotic"
                            {...form.register(`medications.${index}.category`)}
                          />
                          {rowErrors?.category ? (
                            <p className="text-xs text-red-600">
                              {rowErrors.category.message}
                            </p>
                          ) : null}
                        </div>

                        <div className="space-y-1">
                          <Label htmlFor={`med-dosage-${index}`}>Dosage</Label>
                          <Input
                            id={`med-dosage-${index}`}
                            placeholder="500mg twice daily"
                            {...form.register(`medications.${index}.dosage`)}
                          />
                          {rowErrors?.dosage ? (
                            <p className="text-xs text-red-600">
                              {rowErrors.dosage.message}
                            </p>
                          ) : null}
                        </div>

                        <div className="space-y-1">
                          <Label htmlFor={`med-duration-${index}`}>
                            Duration
                          </Label>
                          <Input
                            id={`med-duration-${index}`}
                            placeholder="7 days"
                            {...form.register(`medications.${index}.duration`)}
                          />
                          {rowErrors?.duration ? (
                            <p className="text-xs text-red-600">
                              {rowErrors.duration.message}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="consult-instructions">
              Instructions (optional)
            </Label>
            <Textarea
              id="consult-instructions"
              rows={3}
              placeholder="Rest, hydration, follow-up guidance"
              {...form.register("instructions")}
            />
            {form.formState.errors.instructions ? (
              <p className="text-xs text-red-600">
                {form.formState.errors.instructions.message}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={completeMutation.isPending}
            className="w-full bg-teal-600 text-white hover:bg-teal-700"
          >
            {completeMutation.isPending
              ? "Completing Consultation..."
              : "Complete Consultation"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
