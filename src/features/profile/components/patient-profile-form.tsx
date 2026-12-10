"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ErrorState, LoadingState } from "@/components/feedback/page-states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ProfileImageUploader } from "@/features/uploads/components/profile-image-uploader";
import { isApiError } from "@/lib/api/errors";
import { usePatientProfile, useUpdatePatientProfileMutation } from "../api";
import {
  patientProfileSchema,
  type PatientProfileFormValues,
} from "../schemas";

export function PatientProfileForm() {
  const { data, isLoading, isError, error, refetch } = usePatientProfile();
  const updateMutation = useUpdatePatientProfileMutation();

  const form = useForm<PatientProfileFormValues>({
    resolver: zodResolver(patientProfileSchema),
    defaultValues: {
      fullName: "",
      phoneNumber: "",
      email: "",
      gender: "",
      age: undefined,
      dateOfBirth: "",
      address: "",
      bloodType: "",
      allergies: "",
      chronicDiseases: "",
      profileImageUrl: "",
    },
  });

  useEffect(() => {
    if (!data) return;
    form.reset({
      fullName: data.fullName,
      phoneNumber: data.phoneNumber,
      email: data.email ?? "",
      gender: data.gender ?? "",
      age: data.age ?? undefined,
      dateOfBirth: data.dateOfBirth ? data.dateOfBirth.split("T")[0] : "",
      address: data.address ?? "",
      bloodType: data.bloodType ?? "",
      allergies: data.allergies ?? "",
      chronicDiseases: data.chronicDiseases ?? "",
      profileImageUrl: data.profileImageUrl ?? "",
    });
  }, [data, form]);

  if (isLoading) return <LoadingState rows={3} label="Loading profile" />;
  if (isError) {
    return (
      <ErrorState
        message={isApiError(error) ? error.message : "Could not load profile."}
        onRetry={() => refetch()}
      />
    );
  }

  function onSubmit(values: PatientProfileFormValues) {
    updateMutation.mutate(
      {
        fullName: values.fullName,
        phoneNumber: values.phoneNumber,
        email: values.email || undefined,
        gender:
          values.gender === "Male" || values.gender === "Female"
            ? values.gender
            : undefined,
        age:
          typeof values.age === "number" && !Number.isNaN(values.age)
            ? values.age
            : undefined,
        dateOfBirth: values.dateOfBirth || undefined,
        address: values.address?.trim() || undefined,
        bloodType: values.bloodType?.trim() || undefined,
        allergies: values.allergies?.trim() || undefined,
        chronicDiseases: values.chronicDiseases?.trim() || undefined,
        profileImageUrl: values.profileImageUrl?.trim() || undefined,
      },
      {
        onSuccess: () => toast.success("Profile updated"),
        onError: (err) =>
          toast.error(
            isApiError(err) ? err.message : "Could not update profile."
          ),
      }
    );
  }

  const imageUrl = form.watch("profileImageUrl");

  return (
    <Card className="border-slate-200 bg-white">
      <CardHeader>
        <CardTitle className="text-lg">Personal &amp; Medical Info</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <ProfileImageUploader
          currentUrl={imageUrl}
          fallbackText={data?.fullName.slice(0, 2).toUpperCase() ?? "PT"}
          onUploaded={(url) => form.setValue("profileImageUrl", url)}
        />

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pt-name">Full name</Label>
              <Input id="pt-name" {...form.register("fullName")} />
              {form.formState.errors.fullName ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.fullName.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pt-phone">Phone number</Label>
              <Input id="pt-phone" {...form.register("phoneNumber")} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pt-email">Email</Label>
              <Input id="pt-email" type="email" {...form.register("email")} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pt-gender">Gender</Label>
              <select
                id="pt-gender"
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                {...form.register("gender")}
              >
                <option value="">Not specified</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pt-age">Age</Label>
              <Input
                id="pt-age"
                type="number"
                min={1}
                max={120}
                {...form.register("age", { valueAsNumber: true })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pt-dob">Date of birth</Label>
              <Input id="pt-dob" type="date" {...form.register("dateOfBirth")} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pt-blood">Blood type</Label>
              <Input id="pt-blood" placeholder="O+" {...form.register("bloodType")} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pt-address">Address</Label>
              <Input id="pt-address" {...form.register("address")} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pt-allergies">Allergies</Label>
            <Textarea
              id="pt-allergies"
              rows={2}
              placeholder="e.g. Penicillin, Peanuts"
              {...form.register("allergies")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pt-chronic">Chronic conditions</Label>
            <Textarea
              id="pt-chronic"
              rows={2}
              placeholder="e.g. Mild Asthma"
              {...form.register("chronicDiseases")}
            />
          </div>

          <Button
            type="submit"
            disabled={updateMutation.isPending}
            className="bg-teal-600 text-white hover:bg-teal-700"
          >
            {updateMutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
