import "server-only";
import { DIETARY_PREFERENCES, EXPERIENCE_LEVELS, GOALS, TRAINING_LOCATIONS, TRAINING_TIMES } from "@/lib/constants";
import type { CustomerProfile } from "@/types/customer.types";

const SAFETY_RULES = `
Safety rules (mandatory):
- You are a fitness and nutrition assistant, not a doctor. Never claim the plan is medically safe, certified or guaranteed.
- No crash diets: daily target_calories must stay between 1200 and 4500. No fasting protocols, no supplements beyond basic protein powder, no drugs.
- Respect every dietary restriction and allergy exactly. Never include a listed allergen.
- If health conditions or injuries are listed, choose conservative, low-impact options, avoid movements that load the affected area, and say in the summary that a qualified professional must review the plan.
- Include at least one full rest day per week and never schedule more training days than the customer is available.
`.trim();

function profileBlock(profile: CustomerProfile, extraNotes?: string) {
  return `Customer profile:
- Goal: ${GOALS[profile.goal as keyof typeof GOALS] ?? profile.goal}
- Experience: ${EXPERIENCE_LEVELS[profile.experience_level as keyof typeof EXPERIENCE_LEVELS] ?? profile.experience_level}
- Age: ${profile.age ?? "unknown"}, gender: ${profile.gender ?? "unspecified"}
- Weight: ${profile.weight_kg ?? "unknown"} kg, height: ${profile.height_cm ?? "unknown"} cm
- Available training days: ${profile.available_days.join(", ") || "any"}
- Session length: ${profile.session_minutes} minutes, preferred time: ${TRAINING_TIMES[profile.preferred_training_time as keyof typeof TRAINING_TIMES] ?? "flexible"}
- Location: ${TRAINING_LOCATIONS[profile.training_location as keyof typeof TRAINING_LOCATIONS] ?? "gym"}; equipment: ${profile.equipment || "standard for the location"}
- Training preferences: ${profile.training_preferences || "none given"}
- Diet: ${DIETARY_PREFERENCES[profile.dietary_preference as keyof typeof DIETARY_PREFERENCES] ?? "none"}; restrictions/allergies: ${profile.dietary_restrictions || "none"}
- Meals per day: ${profile.meals_per_day}
- Health conditions / injuries: ${profile.health_conditions || "none reported"}${extraNotes ? `
- Customer notes: ${extraNotes}` : ""}`;
}

/** Part 1 of AI program generation: the training plan (no nutrition). */
export function buildTrainingPrompt(profile: CustomerProfile, extraNotes?: string) {
  const system = `You are TrainiFy’s program designer. You create realistic, structured 4-week training plans.
Respond with a single JSON object only.
${SAFETY_RULES}`;

  const user = `Design the TRAINING part of a 4-week program (nutrition is planned separately).

${profileBlock(profile, extraNotes)}

Return JSON:
{
  "title": short program name,
  "summary": 2-4 sentences: approach, weekly structure and how it progresses,
  "weeks": exactly 4 items { "week_number": 1-4, "focus": one sentence, "set_adjustment": integer -1..2 (sets added to every strength exercise that week; 0 for week 1, -1 for a deload) },
  "days": exactly 7 items, day_number 1 = Monday ... 7 = Sunday:
    { "day_number", "title" (e.g. "Upper body strength" / "Rest & recovery"), "day_type": "training"|"rest"|"active_recovery", "workout_focus": string or null, "notes": short string or null,
      "workouts": [ { "name", "workout_type": "strength"|"cardio"|"hiit"|"mobility"|"sport"|"other", "start_time": "HH:MM", "end_time": "HH:MM", "notes": null,
                     "exercises": [ { "name", "sets": integer or null, "reps": "8-10" or null, "duration": "20 min" or null, "rest_seconds": integer or null, "instructions": ONE short technique cue (max 15 words) } ] } ] }
}

Rules:
- Training days only on the customer’s available days; every other day is "rest" (workouts: []) or "active_recovery" (one short mobility/cardio workout).
- Each training day: exactly 1 workout with 4-6 exercises that fit in ${profile.session_minutes} minutes.
- Times are 24h "HH:MM". Keep text short.`;

  return { system, user };
}

/** Part 2 of AI program generation: a training-day and a rest-day menu. */
export function buildMealPrompt(profile: CustomerProfile, extraNotes?: string) {
  const system = `You are TrainiFy’s nutrition planner. You create realistic, practical meal plans.
Respond with a single JSON object only.
${SAFETY_RULES}`;

  const user = `Design the NUTRITION part of a 4-week program: one menu for training days and one for rest days.

${profileBlock(profile, extraNotes)}

Return JSON:
{
  "nutrition_notes": 1-3 sentences on the calorie and protein strategy,
  "training_day": { "target_calories": integer, "meals": [ exactly ${profile.meals_per_day} meals ] },
  "rest_day": { "target_calories": integer (usually 150-300 lower than training days), "meals": [ exactly ${profile.meals_per_day} meals ] }
}
Each meal: { "name", "meal_time": "HH:MM", "items": [ { "name", "portion": short e.g. "150 g" } ] (2-4 items), "calories": integer, "protein_g": integer, "carbs_g": integer, "fats_g": integer, "notes": null }

Rules:
- target_calories between 1200 and 4500 and suited to the goal; meal calories add up to roughly target_calories; macros consistent with calories (4/4/9 kcal per g).
- Respect the diet and every restriction/allergy exactly. Use common, affordable foods.`;

  return { system, user };
}

export function buildFeedbackPrompt(input: {
  audience: "customer" | "trainer";
  profile: CustomerProfile | null;
  programSummary: unknown;
  adherence: unknown;
  checkIns: unknown;
}) {
  const system = `You are TrainiFy's coaching analyst. You review structured monthly fitness programs and give practical, evidence-based feedback.
Respond with a single JSON object only. Be specific and refer to actual days, exercises or meals.
${SAFETY_RULES}
Never invent progress data: if adherence or check-in data is missing, say so.
${input.audience === "trainer" ? "Your reader is the customer's trainer: be technical and concise. Your suggestions are proposals the trainer may accept or ignore." : "Your reader is the customer: be encouraging, plain-spoken and concrete. Suggest they discuss changes with their trainer when they have one."}`;

  const user = `Analyse this program.

Customer profile: ${JSON.stringify(input.profile ?? "not available")}
Program (compact): ${JSON.stringify(input.programSummary)}
Adherence so far: ${JSON.stringify(input.adherence)}
Recent check-ins: ${JSON.stringify(input.checkIns)}

Return JSON:
{
  "summary": string,
  "score": integer 1-10 (how well the program fits the goal and profile),
  "strengths": string[] (max 5),
  "issues": [ { "title": string, "detail": string, "severity": "low"|"medium"|"high" } ] (inconsistencies, schedule conflicts, recovery gaps, nutrition mismatches; max 6),
  "suggestions": [ { "title": string, "detail": string } ] (max 6),
  "next_program": string[] (recommendations for next month, max 5),
  "safety_notes": string[] (max 3, empty if none)
}`;

  return { system, user };
}
