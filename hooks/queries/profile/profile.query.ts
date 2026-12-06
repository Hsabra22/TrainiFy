import { queryOptions } from "@tanstack/react-query";
import { getMyProfile } from "@/services/profile/profile.service";
import { queryKeys } from "../keys";

export const profileQuery = (userId: string) =>
  queryOptions({
    queryKey: queryKeys.profile(userId),
    queryFn: () => getMyProfile(userId),
    enabled: Boolean(userId),
  });
