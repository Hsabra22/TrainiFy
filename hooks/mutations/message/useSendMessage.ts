"use client";

import { sendMessage } from "@/services/message/message.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useSendMessage() {
  return useAppMutation({
    mutationFn: ({ senderId, recipientId, body }: { senderId: string; recipientId: string; body: string }) => sendMessage(senderId, recipientId, body),
    invalidate: [queryKeys.messages.all],
  });
}
