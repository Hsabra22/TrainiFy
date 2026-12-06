import { z } from "zod";
import type { Tables } from "./database.types";
import type { ProfileSummary } from "./profile.types";
import { optionalText } from "./common.types";

export type Trainer = Tables<"trainers">;
export type Specialty = Tables<"specialties">;
export type ServicePackage = Tables<"service_packages">;

export interface TrainerWithProfile extends Trainer {
  profile: ProfileSummary & { phone?: string | null; is_active?: boolean };
}

export const trainerProfileSchema = z.object({
  headline: optionalText(120),
  bio: optionalText(2000),
  certifications: optionalText(1000),
  years_experience: z.coerce.number().int().min(0).max(70),
  specialty_ids: z.array(z.number().int()).max(8),
});
export type TrainerProfileInput = z.input<typeof trainerProfileSchema>;
export type TrainerProfileValues = z.output<typeof trainerProfileSchema>;

export const createTrainerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the trainer's full name").max(80),
  username: z
    .string()
    .trim()
    .min(3)
    .max(24)
    .regex(/^[a-zA-Z0-9_.]+$/, "Letters, numbers, dots and underscores only"),
  email: z.email("Enter a valid email").trim().toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s-]{7,20}$/, "Enter a valid phone number"),
  password: z.string().min(10, "Temporary password: at least 10 characters").max(72),
  headline: optionalText(120),
  bio: optionalText(2000),
  years_experience: z.coerce.number().int().min(0).max(70),
  specialty_ids: z.array(z.number().int()).max(8),
});
export type CreateTrainerInput = z.input<typeof createTrainerSchema>;
export type CreateTrainerValues = z.output<typeof createTrainerSchema>;

export const packageSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: optionalText(1000),
  kind: z.enum(["trainer_program", "trainer_coaching"]),
  price: z.coerce.number().min(0).max(100000),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "3-letter currency code"),
  duration_weeks: z.coerce.number().int().min(1).max(52),
  is_active: z.boolean(),
});
export type PackageInput = z.input<typeof packageSchema>;
export type PackageValues = z.output<typeof packageSchema>;
