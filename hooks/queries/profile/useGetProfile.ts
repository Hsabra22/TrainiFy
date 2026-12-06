"use client";

import { useQuery } from "@tanstack/react-query";
import { useUser } from "../auth/useUser";
import { profileQuery } from "./profile.query";

/** Full profile row of the signed-in user. */
export function useGetProfile() {
  const { data: me } = useUser();
  return useQuery(profileQuery(me?.id ?? ""));
}
