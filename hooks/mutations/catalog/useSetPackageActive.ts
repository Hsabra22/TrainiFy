"use client";

import { setPackageActive } from "@/services/catalog/catalog.service";
import { useAppMutation } from "../useAppMutation";

export function useSetPackageActive() {
  return useAppMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => setPackageActive(id, active),
    invalidate: [["packages"]],
    success: (_r, v) => (v.active ? "Package activated" : "Package hidden from customers"),
  });
}
