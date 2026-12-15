"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { QrCode } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { ErrorState, LoadingState } from "@/components/feedback/page-states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ProfileImageUploader } from "@/features/uploads/components/profile-image-uploader";
import { isApiError } from "@/lib/api/errors";
import {
  useDoctorProfile,
  useDoctorQrCode,
  useUpdateDoctorProfileMutation,
} from "../api";
import { doctorProfileSchema, type DoctorProfileFormValues } from "../schemas";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-xs text-red-600">
      {message}
    </p>
  );
}

export function DoctorProfileForm() {
  const { data, isLoading, isError, error, refetch } = useDoctorProfile();
  const qrQuery = useDoctorQrCode();
  const updateMutation = useUpdateDoctorProfileMutation();

  const form = useForm<DoctorProfileFormValues>({
    resolver: zodResolver(doctorProfileSchema),
    defaultValues: {
      fullName: "",
      phoneNumber: "",
      email: "",
      specialization: "",
      subSpecialty: "",
      yearsOfExperience: 0,
      consultationFee: 0,
      bio: "",
      degree: "",
      university: "",
      boardCertification: "",
      languagesText: "",
      isAvailable: true,
      profileImageUrl: "",
    },
  });

  const imageUrl = useWatch({ control: form.control, name: "profileImageUrl" });

  useEffect(() => {
    if (!data) return;
    form.reset({
      fullName: data.fullName,
      phoneNumber: data.phoneNumber,
      email: data.email ?? "",
      specialization: data.specialization,
      subSpecialty: data.subSpecialty ?? "",
      yearsOfExperience: data.yearsOfExperience,
      consultationFee: data.consultationFee,
      bio: data.bio ?? "",
      degree: data.degree ?? "",
      university: data.university ?? "",
      boardCertification: data.boardCertification ?? "",
      languagesText: data.languages.join(", "),
      isAvailable: data.isAvailable,
      profileImageUrl: data.profileImageUrl ?? "",
    });
  }, [data, form]);

  if (isLoading) return <LoadingState rows={3} label="Loading doctor profile" />;
  if (isError) {
    return (
      <ErrorState
        message={
          isApiError(error) ? error.message : "Could not load doctor profile."
        }
        onRetry={() => refetch()}
      />
    );
  }

  function onSubmit(values: DoctorProfileFormValues) {
    const languages = (values.languagesText ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    updateMutation.mutate(
      {
        fullName: values.fullName,
        phoneNumber: values.phoneNumber,
        email: values.email ?? "",
        specialization: values.specialization,
        subSpecialty: values.subSpecialty?.trim() ?? "",
        yearsOfExperience: values.yearsOfExperience,
        consultationFee: values.consultationFee,
        bio: values.bio?.trim() ?? "",
        degree: values.degree?.trim() ?? "",
        university: values.university?.trim() ?? "",
        boardCertification: values.boardCertification?.trim() ?? "",
        languages,
        isAvailable: values.isAvailable,
        profileImageUrl: values.profileImageUrl?.trim() || undefined,
      },
      {
        onSuccess: () => toast.success("Doctor profile updated"),
        onError: (err) =>
          toast.error(
            isApiError(err) ? err.message : "Could not update doctor profile."
          ),
      }
    );
  }

  const qrValue = qrQuery.data ?? data?.qrCodeKey ?? null;
  const { errors } = form.formState;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card className="border-slate-200 bg-white lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-lg">Doctor Profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <ProfileImageUploader
            currentUrl={imageUrl}
            fallbackText={data?.fullName.slice(0, 2).toUpperCase() ?? "DR"}
            onUploaded={(url) => form.setValue("profileImageUrl", url)}
          />

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="doc-name">Full name</Label>
                <Input
                  id="doc-name"
                  aria-invalid={Boolean(errors.fullName)}
                  {...form.register("fullName")}
                />
                <FieldError message={errors.fullName?.message} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-phone">Phone number</Label>
                <Input
                  id="doc-phone"
                  aria-invalid={Boolean(errors.phoneNumber)}
                  {...form.register("phoneNumber")}
                />
                <FieldError message={errors.phoneNumber?.message} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-email">Email</Label>
                <Input
                  id="doc-email"
                  type="email"
                  aria-invalid={Boolean(errors.email)}
                  {...form.register("email")}
                />
                <FieldError message={errors.email?.message} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-spec">Specialization</Label>
                <Input
                  id="doc-spec"
                  aria-invalid={Boolean(errors.specialization)}
                  {...form.register("specialization")}
                />
                <FieldError message={errors.specialization?.message} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-subspec">Sub-specialty</Label>
                <Input id="doc-subspec" {...form.register("subSpecialty")} />
                <FieldError message={errors.subSpecialty?.message} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-exp">Years of experience</Label>
                <Input
                  id="doc-exp"
                  type="number"
                  min={0}
                  aria-invalid={Boolean(errors.yearsOfExperience)}
                  {...form.register("yearsOfExperience", { valueAsNumber: true })}
                />
                <FieldError message={errors.yearsOfExperience?.message} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-fee">Consultation fee (EGP)</Label>
                <Input
                  id="doc-fee"
                  type="number"
                  min={0}
                  aria-invalid={Boolean(errors.consultationFee)}
                  {...form.register("consultationFee", { valueAsNumber: true })}
                />
                <FieldError message={errors.consultationFee?.message} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-degree">Degree</Label>
                <Input id="doc-degree" {...form.register("degree")} />
                <FieldError message={errors.degree?.message} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-uni">University</Label>
                <Input id="doc-uni" {...form.register("university")} />
                <FieldError message={errors.university?.message} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-board">Board Certification</Label>
                <Input id="doc-board" {...form.register("boardCertification")} />
                <FieldError message={errors.boardCertification?.message} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="doc-langs">Languages (comma-separated)</Label>
              <Input
                id="doc-langs"
                placeholder="English, Arabic"
                {...form.register("languagesText")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="doc-bio">Bio</Label>
              <Textarea
                id="doc-bio"
                rows={3}
                aria-invalid={Boolean(errors.bio)}
                {...form.register("bio")}
              />
              <FieldError message={errors.bio?.message} />
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300 text-teal-600"
                {...form.register("isAvailable")}
              />
              Accepting new appointments
            </label>

            <Button
              type="submit"
              disabled={updateMutation.isPending}
              className="bg-teal-600 text-white hover:bg-teal-700"
            >
              {updateMutation.isPending ? "Saving..." : "Save Profile"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-slate-200 bg-white h-fit">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <QrCode className="h-4 w-4 text-teal-700" />
            Clinic Linking QR Code
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-3 text-center">
          {qrValue ? (
            <>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <QRCodeSVG
                  value={qrValue}
                  size={176}
                  data-testid="doctor-qr-svg"
                />
              </div>
              <p className="font-mono text-xs font-medium text-slate-700">
                {qrValue}
              </p>
              <p className="text-xs text-slate-500">
                Clinic administrators scan this QR key to link you to a clinic.
              </p>
            </>
          ) : (
            <p className="text-sm text-slate-500">Loading QR code...</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
