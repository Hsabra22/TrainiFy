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

export function buildProgramPrompt(profile: CustomerProfile, extraNotes?: string) {
  const system = `You are TrainiFy's program designer. You create structured, realistic monthly training and nutrition programs.
Respond with a single JSON object only. No markdown, no commentary.
${SAFETY_RULES}`;

  const user = `Design a 4-week program for this customer.

Customer profile:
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
- Health conditions / injuries: ${profile.health_conditions || "none reported"}
${extraNotes ? `- Customer notes: ${extraNotes}` : ""}

Return JSON with exactly this structure:
{
  "title": string (short program name),
  "summary": string (2-4 sentences: approach, weekly structure, nutrition strategy),
  "weeks": [ exactly 4 items: { "week_number": 1-4, "focus": string, "set_adjustment": integer -1..2 (sets added to every strength exercise that week vs the template; use 0 for week 1 and -1 for a deload) } ],
  "days": [ exactly 7 items, day_number 1 = Monday ... 7 = Sunday:
    {
      "day_number": 1-7,
      "title": string (e.g. "Upper body strength" or "Rest & recovery"),
      "day_type": "training" | "rest" | "active_recovery",
      "workout_focus": string or null,
      "target_calories": integer,
      "notes": string or null,
      "activities": [ { "activity": string, "start_time": "HH:MM", "end_time": "HH:MM" } ],
      "workouts": [ { "name": string, "workout_type": "strength"|"cardio"|"hiit"|"mobility"|"sport"|"other", "start_time": "HH:MM", "end_time": "HH:MM", "notes": string or null,
                     "exercises": [ { "name": string, "sets": integer or null, "reps": string or null (e.g. "8-10"), "duration": string or null (e.g. "20 min"), "rest_seconds": integer or null, "instructions": string (one or two sentences of technique cues) } ] } ],
      "meals": [ { "name": string, "meal_time": "HH:MM", "items": [ { "name": string, "portion": string (e.g. "150 g") } ], "calories": integer, "protein_g": integer, "carbs_g": integer, "fats_g": integer, "notes": string or null } ]
    }
  ]
}

Requirements:
- Training days must fall on the customer's available days; other days are "rest" or "active_recovery" with an empty or light workouts list.
- Every training day: 1 workout with 4-8 exercises that fit in ${profile.session_minutes} minutes, with sets, reps or duration, rest_seconds and instructions.
- Every day (including rest days): exactly ${profile.meals_per_day} meals with realistic portions; meal calories should add up to roughly target_calories; macros must be consistent with calories.
- Times are 24h "HH:MM" and must not overlap.`;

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
