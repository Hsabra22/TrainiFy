"use client";

import { register } from "@/services/auth/auth.service";
import type { RegisterInput } from "@/types/auth.types";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useRegister() {
  return useAppMutation({
    mutationFn: (input: RegisterInput) => register(input),
    invalidate: [queryKeys.me],
    errorToast: false,
  });
}
