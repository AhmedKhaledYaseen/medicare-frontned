"use client";

import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import type { UploadResultDto } from "@/lib/api/types";
import { bffFetch } from "@/lib/client/http";

export const MAX_PROFILE_IMAGE_BYTES = 3 * 1024 * 1024;
export const ALLOWED_IMAGE_MIME_TYPES = ["image/jpeg", "image/png"] as const;

export const uploadFileSchema = z
  .custom<File>((val) => typeof File !== "undefined" && val instanceof File, {
    message: "Please choose an image file.",
  })
  .refine(
    (file) =>
      (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type),
    { message: "Only JPG and PNG images are supported." }
  )
  .refine((file) => file.size <= MAX_PROFILE_IMAGE_BYTES, {
    message: "Image must be 3 MB or smaller.",
  });

export function useUploadProfileImageMutation() {
  return useMutation({
    mutationFn: (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      return bffFetch<UploadResultDto>("/upload/profile-image", {
        method: "POST",
        body: formData,
      });
    },
  });
}
