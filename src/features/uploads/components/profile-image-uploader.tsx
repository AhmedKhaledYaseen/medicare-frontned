"use client";

import { Upload } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Label } from "@/components/ui/label";
import { isApiError } from "@/lib/api/errors";
import { uploadFileSchema, useUploadProfileImageMutation } from "../api";

export function ProfileImageUploader({
  currentUrl,
  fallbackText = "MC",
  onUploaded,
}: {
  currentUrl: string | null | undefined;
  fallbackText?: string;
  onUploaded: (url: string) => void;
}) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const uploadMutation = useUploadProfileImageMutation();

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage(null);

    const parsed = uploadFileSchema.safeParse(file);
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Invalid image file.");
      return;
    }

    uploadMutation.mutate(file, {
      onSuccess: (res) => {
        toast.success("Profile photo uploaded");
        onUploaded(res.url);
      },
      onError: (err) => {
        setErrorMessage(
          isApiError(err) ? err.message : "Failed to upload photo."
        );
      },
    });
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <Avatar className="h-16 w-16 border border-slate-200">
        {currentUrl ? <AvatarImage src={currentUrl} alt="Profile photo" /> : null}
        <AvatarFallback className="bg-teal-50 text-teal-800 font-semibold">
          {fallbackText}
        </AvatarFallback>
      </Avatar>

      <div className="space-y-1.5">
        <Label
          htmlFor="profile-photo-input"
          className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Upload className="h-4 w-4 text-teal-700" />
          {uploadMutation.isPending ? "Uploading..." : "Upload photo"}
        </Label>
        <input
          id="profile-photo-input"
          type="file"
          accept="image/jpeg,image/png"
          disabled={uploadMutation.isPending}
          onChange={handleFileChange}
          className="sr-only"
        />
        <p className="text-xs text-slate-500">JPG or PNG, up to 3 MB.</p>
        {errorMessage ? (
          <p role="alert" className="text-xs text-red-600">
            {errorMessage}
          </p>
        ) : null}
      </div>
    </div>
  );
}
