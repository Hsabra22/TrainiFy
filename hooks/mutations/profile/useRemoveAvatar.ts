"use client";

import { removeAvatar } from "@/services/profile/profile.service";
import { useAppMutation } from "../useAppMutation";

export function useRemoveAvatar() {
  return useAppMutation({
    mutationFn: (userId: string) => removeAvatar(userId),
    invalidate: [["profile"]],
    success: "Photo removed",
  });
}
