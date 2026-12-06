"use client";

import { signOut } from "@/services/auth/auth.service";
import { useAppMutation } from "../useAppMutation";

export function useSignOut() {
  return useAppMutation({
    mutationFn: () => signOut(),
    invalidate: [],
  });
}
