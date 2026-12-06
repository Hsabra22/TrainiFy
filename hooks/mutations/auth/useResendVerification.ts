"use client";

import { resendVerification } from "@/services/auth/auth.service";
import { useAppMutation } from "../useAppMutation";

export function useResendVerification() {
  return useAppMutation({
    mutationFn: (email: string) => resendVerification(email),
    invalidate: [],
    success: "Verification email sent",
  });
}
