"use client";

import { deleteAccount } from "@/services/auth/auth.service";
import { useAppMutation } from "../useAppMutation";

export function useDeleteAccount() {
  return useAppMutation({
    mutationFn: () => deleteAccount(),
    invalidate: [],
    success: "Your account has been closed",
  });
}
