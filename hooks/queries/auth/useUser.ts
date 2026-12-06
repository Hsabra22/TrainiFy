"use client";

import { useQuery } from "@tanstack/react-query";
import { meQuery } from "./auth.query";

/** The signed-in user ({ id, email, role, fullName }) or null when signed out. */
export function useUser() {
  return useQuery(meQuery());
}
