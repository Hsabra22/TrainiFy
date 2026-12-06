"use client";

import { createPackage, updatePackage } from "@/services/catalog/catalog.service";
import type { PackageValues } from "@/types/trainer.types";
import { useAppMutation } from "../useAppMutation";

export function useSavePackage() {
  return useAppMutation({
    mutationFn: ({ id, input }: { id?: string; input: PackageValues }) => (id ? updatePackage(id, input) : createPackage(input)),
    invalidate: [["packages"]],
    success: (_r, v) => (v.id ? "Package updated" : "Package created"),
  });
}
