import type { NextRequest } from "next/server";
import { z } from "zod";
import { ApiError } from "@/lib/errors";
import { assertSameOrigin, handleRouteError, ok, parseBody } from "@/lib/http/api-response";
import { requireApiUser } from "@/lib/auth/session";
import { generateStructured } from "@/lib/ai/groq";
import { buildMealPrompt, buildTrainingPrompt } from "@/lib/ai/prompts";
import { expandAiProgram, mergeAiPlans } from "@/lib/ai/program-expansion";
import { withAiQuota } from "@/lib/ai/quota";
import { aiMealPlanSchema, aiTrainingPlanSchema, generateProgramRequestSchema } from "@/types/ai.types";
import type { Json } from "@/types/database.types";

export const maxDuration = 120;

const bodySchema = generateProgramRequestSchema.extend({ customerId: z.uuid().optional() });

/**
 * Generates a 4-week AI program.
 *  - customers: for themselves; published directly unless health flags or an
 *    active coach require human review (decided in the database).
 *  - trainers/admins: an AI-assisted DRAFT for one of their clients.
 */
export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const { user, db } = await requireApiUser(req, { roles: ["customer", "trainer", "admin"] });
    const body = await parseBody(req, bodySchema);

    const customerId = user.role === "customer" ? user.id : body.customerId;
    if (!customerId) throw new ApiError("Choose the client this program is for.", 422);

    const today = new Date().toISOString().slice(0, 10);
    if (body.startDate < today) throw new ApiError("The start date can not be in the past.", 422);

    const { data: profile, error: profileError } = await db
      .from("customer_profiles")
      .select("*")
      .eq("profile_id", customerId)
      .maybeSingle();
    if (profileError) throw new ApiError(profileError.message, 400);
    if (!profile) {
      throw new ApiError(
        user.role === "customer" ? "Complete your fitness profile first." : "This client has not completed a fitness profile yet.",
        409,
      );
    }

    // One live program per period: refuse before spending AI tokens or quota.
    const { data: conflict, error: conflictError } = await db.rpc("program_conflict", {
      p_customer: customerId,
      p_start: body.startDate,
      p_weeks: 4,
    });
    if (conflictError) throw new ApiError(conflictError.message, 400);
    if (conflict) {
      const c = conflict as { title: string; status: string; start_date: string; end_date: string; next_free: string };
      const who = user.role === "customer" ? "You already have" : "This client already has";
      throw new ApiError(
        `${who} a program for these dates: "${c.title}" (${c.status.replace("_", " ")}, ${c.start_date} to ${c.end_date}). ` +
          `Pick a start date from ${c.next_free}, or ask the trainer to edit the current program.`,
        409,
      );
    }

    // 1 generation per user per hour (enforced in Postgres); refunded if the AI or save fails.
    const programId = await withAiQuota(db, "generate_program", async () => {
      // Two small requests in parallel on different models (each model has its own
      // free-tier token budget) — far more reliable than one long JSON document.
      const trainingPrompt = buildTrainingPrompt(profile, body.notes);
      const mealPrompt = buildMealPrompt(profile, body.notes);
      const [training, nutrition] = await Promise.all([
        generateStructured({
          system: trainingPrompt.system,
          user: trainingPrompt.user,
          schema: aiTrainingPlanSchema,
          name: "training_plan",
          chain: "long",
          temperature: 0.5,
          maxTokens: 3500,
        }),
        generateStructured({
          system: mealPrompt.system,
          user: mealPrompt.user,
          schema: aiMealPlanSchema,
          name: "meal_plan",
          chain: "quality",
          temperature: 0.5,
          maxTokens: 3000,
        }),
      ]);

      const payload = expandAiProgram(mergeAiPlans(training.data, nutrition.data), body.startDate);
      const { data: id, error: importError } = await db.rpc("import_program", {
        p_customer: customerId,
        p_payload: payload as unknown as Json,
        p_source: user.role === "customer" ? "ai" : "trainer",
      });
      if (importError || !id) throw new ApiError(importError?.message ?? "Could not save the program.", 400);
      return id;
    });

    const { data: saved } = await db.from("programs").select("status, review_reason").eq("id", programId).maybeSingle();
    return ok({ programId, status: saved?.status ?? "draft", reviewReason: saved?.review_reason ?? null });
  } catch (error) {
    return handleRouteError(error);
  }
}
