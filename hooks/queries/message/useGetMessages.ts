"use client";

import { useQuery } from "@tanstack/react-query";
import { useUser } from "../auth/useUser";
import { contactsQuery, conversationsQuery, threadQuery, unreadQuery } from "./message.query";

export function useGetConversations() {
  const { data: me } = useUser();
  return useQuery(conversationsQuery(me?.id ?? ""));
}

export function useGetThread(partnerId: string | null) {
  const { data: me } = useUser();
  return useQuery(threadQuery(me?.id ?? "", partnerId ?? ""));
}

export function useGetUnreadCount() {
  const { data: me } = useUser();
  return useQuery(unreadQuery(me?.id ?? ""));
}

export function useGetContacts() {
  const { data: me } = useUser();
  return useQuery(contactsQuery(me?.id ?? "", me?.role ?? ""));
}
