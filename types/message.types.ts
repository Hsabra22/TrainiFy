import { z } from "zod";
import type { Tables } from "./database.types";
import type { ProfileSummary } from "./profile.types";

export type Message = Tables<"messages">;

/** A thread message; messages that carry an AI program review link to it. */
export type ThreadMessage = Message & { review: { id: string; program_id: string; score: number | null } | null };

export interface Conversation {
  partner: ProfileSummary;
  lastMessage: Message;
  unread: number;
}

export const sendMessageSchema = z.object({
  body: z.string().trim().min(1, "Write a message").max(4000),
});
