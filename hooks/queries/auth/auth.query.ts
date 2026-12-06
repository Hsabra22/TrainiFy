import { queryOptions } from "@tanstack/react-query";
import { getMe } from "@/services/auth/auth.service";
import { queryKeys } from "../keys";

export const meQuery = () =>
  queryOptions({
    queryKey: queryKeys.me,
    queryFn: getMe,
    staleTime: 5 * 60_000,
    retry: false,
  });
