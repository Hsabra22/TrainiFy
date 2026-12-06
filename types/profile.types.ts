import { z } from "zod";
import type { Tables } from "./database.types";

export type Profile = Tables<"profiles">;
export type ProfileSummary = Pick<Profile, "user_id" | "full_name" | "username" | "avatar_path" | "role" | "email">;

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(2, "Enter your full name").max(80),
  username: z
    .string()
    .trim()
    .min(3, "At least 3 characters")
    .max(24)
    .regex(/^[a-zA-Z0-9_.]+$/, "Letters, numbers, dots and underscores only"),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s-]{7,20}$/, "Enter a valid phone number")
    .or(z.literal("")),
});
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
export const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
