"use client";

import { useQuery } from "@tanstack/react-query";
import { packagesQuery, specialtiesQuery } from "./catalog.query";

export function useGetSpecialties() {
  return useQuery(specialtiesQuery());
}

export function useGetPackages(includeInactive = false) {
  return useQuery(packagesQuery(includeInactive));
}
