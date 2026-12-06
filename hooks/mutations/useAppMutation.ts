"use client";

import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/errors";

interface AppMutationOptions<TVars, TResult> {
  mutationFn: (variables: TVars) => Promise<TResult>;
  /** Query keys (prefixes) to refetch after success. */
  invalidate?: QueryKey[] | ((variables: TVars, result: TResult) => QueryKey[]);
  /** Query keys refetched after success OR failure (e.g. quotas). */
  settledInvalidate?: QueryKey[];
  /** Toast shown on success; return null to stay silent. */
  success?: string | ((result: TResult, variables: TVars) => string | null);
  /** Prefix for the error toast. Set to false to handle errors yourself. */
  errorToast?: boolean;
  onSuccess?: (result: TResult, variables: TVars) => void;
}

/** useMutation with consistent toasts and cache invalidation. */
export function useAppMutation<TVars = void, TResult = void>(options: AppMutationOptions<TVars, TResult>) {
  const queryClient = useQueryClient();
  return useMutation<TResult, Error, TVars>({
    mutationFn: options.mutationFn,
    onSuccess: async (result, variables) => {
      const keys = typeof options.invalidate === "function" ? options.invalidate(variables, result) : (options.invalidate ?? []);
      await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      const message = typeof options.success === "function" ? options.success(result, variables) : options.success;
      if (message) toast.success(message);
      options.onSuccess?.(result, variables);
    },
    onError: (error) => {
      if (options.errorToast !== false) toast.error(getErrorMessage(error));
    },
    onSettled: () => Promise.all((options.settledInvalidate ?? []).map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
  });
}
