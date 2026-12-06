"use client";

import { saveFitnessProfile } from "@/services/customer/customer.service";
import type { FitnessProfileValues } from "@/types/customer.types";
import { useAppMutation } from "../useAppMutation";

export function useSaveFitnessProfile() {
  return useAppMutation({
    mutationFn: ({ userId, values }: { userId: string; values: FitnessProfileValues }) => saveFitnessProfile(userId, values),
    invalidate: [["fitness"]],
    success: "Fitness profile saved",
  });
}
