import type { NextRequest } from "next/server";
import { ApiError } from "@/lib/errors";
import { assertSameOrigin, handleRouteError, ok, parseBody } from "@/lib/http/api-response";
import { requireApiUser } from "@/lib/auth/session";
import { generateStructured } from "@/lib/ai/groq";
import { buildFeedbackPrompt } from "@/lib/ai/prompts";
import { computeAdherence, summarizeForAi } from "@/lib/program/stats";
import { getProgramTree } from "@/services/program/program.service";
import { listCompletions, listCheckIns } from "@/services/progress/progress.service";
import { getFitnessProfile } from "@/services/customer/customer.service";
import { aiFeedbackContentSchema, analyzeProgramRequestSchema } from "@/types/ai.types";
import type { Json } from "@/types/database.types";

export const maxDuration = 90;

/**
 * AI analysis of a program. The result is stored as a separate feedback record;
 * it never modifies the program. Trainers decide what (if anything) to apply.
 */
export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const { user, db } = await requireApiUser(req);
    const body = await parseBody(req, analyzeProgramRequestSchema);
    const audience = user.role === "customer" ? "customer" : body.audience;

    // RLS decides whether the caller may read this program at all.
    const tree = await getProgramTree(body.programId, db).catch(() => {
      throw new ApiError("Program not found.", 404);
    });
    if (tree.status === "draft" && user.role === "customer") throw new ApiError("Program not found.", 404);

    const { data: allowed, error: quotaError } = await db.rpc("consume_ai_quota", {
      p_kind: "analyze_program",
      p_limit: 10,
      p_window_minutes: 24 * 60,
    });
    if (quotaError) throw new ApiError(quotaError.message, 400);
    if (!allowed) throw new ApiError("You've reached today's limit of 10 AI analyses. Please try again tomorrow.", 429);

    const [logs, checkIns, profile] = await Promise.all([
      listCompletions(tree.id, db),
      listCheckIns(tree.customer_id, db).catch(() => []),
      getFitnessProfile(tree.customer_id, db).catch(() => null),
    ]);

    // Keep the prompt small: week 1 in full, later weeks as compact per-week stats.
    const summary = summarizeForAi(tree, tree.days);
    const weekOne = summary.days.filter((day) => day.week === 1);
    const laterWeeks = tree.weeks
      .filter((week) => week.week_number > 1)
      .map((week) => {
        const days = tree.days.filter((day) => day.week_number === week.week_number);
        return {
          week: week.week_number,
          notes: week.notes,
          training_days: days.filter((day) => day.day_type === "training").length,
          total_sets: days.reduce(
            (sum, day) => sum + day.workouts.reduce((s, w) => s + w.exercises.reduce((e, x) => e + (x.sets ?? 0), 0), 0),
            0,
          ),
          avg_kcal_target: Math.round(days.reduce((sum, day) => sum + (day.target_calories ?? 0), 0) / Math.max(days.length, 1)),
        };
      });

    const prompt = buildFeedbackPrompt({
      audience,
      profile,
      programSummary: { ...summary, days: weekOne, later_weeks: laterWeeks },
      adherence: logs.length ? computeAdherence(tree.days, logs) : "no completions logged yet",
      checkIns: checkIns.slice(0, 4).map((c) => ({
        date: c.created_at.slice(0, 10),
        weight_kg: c.weight_kg,
        energy: c.energy_level,
        sleep: c.sleep_quality,
        adherence: c.adherence_rating,
        wins: c.wins,
        challenges: c.challenges,
      })),
    });

    const { data: content, model } = await generateStructured({
      system: prompt.system,
      user: prompt.user,
      schema: aiFeedbackContentSchema,
      temperature: 0.3,
      maxTokens: 2500,
    });

    const { data: feedback, error } = await db
      .from("ai_feedback")
      .insert({
        program_id: tree.id,
        customer_id: tree.customer_id,
        requested_by: user.id,
        audience,
        model,
        content: content as unknown as NonNullable<Json>,
      })
      .select("*")
      .single();
    if (error) throw new ApiError(error.message, 400);
    return ok({ feedback });
  } catch (error) {
    return handleRouteError(error);
  }
}
