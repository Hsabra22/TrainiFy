import { z } from "zod";
import type { Tables } from "./database.types";
import type { ProfileSummary } from "./profile.types";

export type Order = Tables<"orders">;
export type OrderEvent = Tables<"order_events">;
export type CoachingRelationship = Tables<"coaching_relationships">;

export interface OrderWithParties extends Order {
  customer: ProfileSummary | null;
  trainer: ProfileSummary | null;
}

export interface OrderDetail extends OrderWithParties {
  events: (OrderEvent & { actor: Pick<ProfileSummary, "full_name" | "role"> | null })[];
}

export const createOrderSchema = z.object({
  packageId: z.uuid(),
  trainerId: z.uuid().nullable(),
  note: z.string().trim().max(1000).optional(),
});
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const paymentReferenceSchema = z.object({
  reference: z.string().trim().min(3, "Describe how and when you paid").max(500),
});
