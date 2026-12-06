"use client";

import { useEffect, useState } from "react";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { getAiCooldown, type AiKind } from "@/services/ai/ai.service";
import { queryKeys } from "../keys";

export const aiCooldownQuery = (kind: AiKind) =>
  queryOptions({ queryKey: queryKeys.aiCooldown(kind), queryFn: () => getAiCooldown(kind), staleTime: 30_000 });

/**
 * AI actions are limited to one per hour per user (enforced in the database).
 * Returns whether the action is available and a human label for the wait.
 */
export function useAiCooldown(kind: AiKind) {
  const query = useQuery(aiCooldownQuery(kind));
  const [now, setNow] = useState(() => Date.now());
  const until = query.data ? new Date(query.data).getTime() : 0;
  const waiting = until > now;

  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, [waiting]);

  const minutes = waiting ? Math.max(1, Math.ceil((until - now) / 60_000)) : 0;
  return {
    ready: !waiting,
    minutes,
    label: waiting ? `Available again in ${minutes} min` : null,
    isLoading: query.isLoading,
  };
}
