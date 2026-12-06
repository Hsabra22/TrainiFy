"use client";

import { updateMyProfile } from "@/services/profile/profile.service";
import type { ProfileUpdateInput } from "@/types/profile.types";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useUpdateProfile() {
  return useAppMutation({
    mutationFn: ({ userId, input }: { userId: string; input: ProfileUpdateInput }) => updateMyProfile(userId, input),
    invalidate: [queryKeys.me, ["profile"]],
    success: "Profile saved",
  });
}
