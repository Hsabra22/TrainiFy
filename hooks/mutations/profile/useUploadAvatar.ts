"use client";

import { uploadAvatar } from "@/services/profile/profile.service";
import { useAppMutation } from "../useAppMutation";

export function useUploadAvatar() {
  return useAppMutation({
    mutationFn: ({ userId, file }: { userId: string; file: File }) => uploadAvatar(userId, file),
    invalidate: [["profile"]],
    success: "Photo updated",
  });
}
