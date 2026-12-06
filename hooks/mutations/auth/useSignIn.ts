"use client";

import { signIn } from "@/services/auth/auth.service";
import type { LoginInput } from "@/types/auth.types";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useSignIn() {
  return useAppMutation({
    mutationFn: (input: LoginInput) => signIn(input),
    invalidate: [queryKeys.me],
    errorToast: false,
  });
}
