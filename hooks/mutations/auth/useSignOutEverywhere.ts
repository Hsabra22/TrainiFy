"use client";

import { signOutEverywhere } from "@/services/auth/auth.service";
import { useAppMutation } from "../useAppMutation";

export function useSignOutEverywhere() {
  return useAppMutation({
    mutationFn: () => signOutEverywhere(),
    invalidate: [],
    success: "Signed out on all devices",
  });
}
