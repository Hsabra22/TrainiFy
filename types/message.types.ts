import { z } from "zod";
import type { Tables } from "./database.types";
import type { ProfileSummary } from "./profile.types";

export type Message = Tables<"messages">;

export interface Conversation {
  partner: ProfileSummary;
  lastMessage: Message;
  unread: number;
}

export const sendMessageSchema = z.object({
  body: z.string().trim().min(1, "Write a message").max(4000),
});
