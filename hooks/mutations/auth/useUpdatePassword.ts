"use client";

import { updatePassword } from "@/services/auth/auth.service";
import { useAppMutation } from "../useAppMutation";

export function useUpdatePassword() {
  return useAppMutation({
    mutationFn: (password: string) => updatePassword(password),
    invalidate: [],
    success: "Password updated",
  });
}
