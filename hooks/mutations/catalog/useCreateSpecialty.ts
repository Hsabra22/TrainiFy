"use client";

import { createSpecialty } from "@/services/catalog/catalog.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useCreateSpecialty() {
  return useAppMutation({
    mutationFn: (name: string) => createSpecialty(name),
    invalidate: [queryKeys.specialties],
    success: "Specialty added",
  });
}
