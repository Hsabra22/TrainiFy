"use client";

import { markConversationRead } from "@/services/message/message.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useMarkConversationRead() {
  return useAppMutation({
    mutationFn: (partnerId: string) => markConversationRead(partnerId),
    invalidate: [queryKeys.messages.all],
    errorToast: false,
  });
}
