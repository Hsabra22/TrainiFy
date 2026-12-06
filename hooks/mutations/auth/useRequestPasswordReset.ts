"use client";

import { requestPasswordReset } from "@/services/auth/auth.service";
import { useAppMutation } from "../useAppMutation";

export function useRequestPasswordReset() {
  return useAppMutation({
    mutationFn: (email: string) => requestPasswordReset(email),
    invalidate: [],
  });
}
