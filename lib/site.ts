export const SITE = {
  name: "TrainiFy",
  tagline: "AI precision. Real trainers. Results you can see and feel.",
  description:
    "Monthly fitness coaching that combines AI-personalised programs with real human trainers: training and nutrition calendars, check-ins, progress tracking and ongoing coaching.",
  supportEmail: "support@trainify.app",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
} as const;

/** Safety note shown wherever AI generated content appears. */
export const AI_DISCLAIMER =
  "AI-generated guidance is not medical advice and is not reviewed by a certified professional unless a trainer approves it. Consult a doctor before starting a new program, especially if you have a health condition or injury.";
