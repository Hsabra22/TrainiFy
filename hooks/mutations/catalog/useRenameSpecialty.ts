"use client";

import { renameSpecialty } from "@/services/catalog/catalog.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useRenameSpecialty() {
  return useAppMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) => renameSpecialty(id, name),
    invalidate: [queryKeys.specialties],
    success: "Specialty renamed",
  });
}
