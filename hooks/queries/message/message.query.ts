import { queryOptions } from "@tanstack/react-query";
import { countUnread, listContacts, listConversations, listThread } from "@/services/message/message.service";
import { queryKeys } from "../keys";

export const conversationsQuery = (userId: string) =>
  queryOptions({
    queryKey: queryKeys.messages.conversations(userId),
    queryFn: () => listConversations(userId),
    enabled: Boolean(userId),
    refetchInterval: 20_000,
  });

export const threadQuery = (userId: string, partnerId: string) =>
  queryOptions({
    queryKey: queryKeys.messages.thread(userId, partnerId),
    queryFn: () => listThread(userId, partnerId),
    enabled: Boolean(userId && partnerId),
    refetchInterval: 8_000,
  });

export const unreadQuery = (userId: string) =>
  queryOptions({
    queryKey: queryKeys.messages.unread(userId),
    queryFn: () => countUnread(userId),
    enabled: Boolean(userId),
    refetchInterval: 30_000,
  });

export const contactsQuery = (userId: string, role: string) =>
  queryOptions({
    queryKey: queryKeys.messages.contacts(userId),
    queryFn: () => listContacts(userId, role),
    enabled: Boolean(userId && role),
  });
