/** Domain enums and their display labels. Keep in sync with the database check constraints. */

export const ROLES = ["customer", "trainer", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const GOALS = {
  lose_fat: "Lose fat",
  build_muscle: "Build muscle",
  stay_fit: "Stay fit",
  improve_endurance: "Improve endurance",
  general_health: "General health",
} as const;
export type Goal = keyof typeof GOALS;

export const EXPERIENCE_LEVELS = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
} as const;
export type ExperienceLevel = keyof typeof EXPERIENCE_LEVELS;

export const GENDERS = {
  male: "Male",
  female: "Female",
  other: "Other",
  prefer_not_to_say: "Prefer not to say",
} as const;
export type Gender = keyof typeof GENDERS;

export const TRAINING_TIMES = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
  flexible: "Flexible",
} as const;

export const TRAINING_LOCATIONS = {
  gym: "Gym",
  home: "Home",
  outdoor: "Outdoor",
  mixed: "Mixed",
} as const;

export const DIETARY_PREFERENCES = {
  none: "No preference",
  vegetarian: "Vegetarian",
  vegan: "Vegan",
  pescatarian: "Pescatarian",
  keto: "Keto",
  halal: "Halal",
  other: "Other",
} as const;

export const WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export type WeekDay = (typeof WEEK_DAYS)[number];

export const DAY_TYPES = {
  training: "Training",
  rest: "Rest",
  active_recovery: "Active recovery",
} as const;
export type DayType = keyof typeof DAY_TYPES;

export const WORKOUT_TYPES = {
  strength: "Strength",
  cardio: "Cardio",
  hiit: "HIIT",
  mobility: "Mobility",
  sport: "Sport",
  other: "Other",
} as const;
export type WorkoutType = keyof typeof WORKOUT_TYPES;

export const PROGRAM_STATUSES = {
  draft: "Draft",
  pending_review: "Awaiting review",
  published: "Active",
  completed: "Completed",
  archived: "Archived",
} as const;
export type ProgramStatus = keyof typeof PROGRAM_STATUSES;

export const ORDER_STATUSES = {
  pending_payment: "Awaiting payment",
  awaiting_trainer: "Awaiting trainer",
  active: "Active",
  completed: "Completed",
  cancelled: "Cancelled",
} as const;
export type OrderStatus = keyof typeof ORDER_STATUSES;

export const PAYMENT_STATUSES = {
  pending: "Pending",
  submitted: "Payment submitted",
  paid: "Paid",
  rejected: "Rejected",
  refunded: "Refunded",
} as const;
export type PaymentStatus = keyof typeof PAYMENT_STATUSES;

export const ASSIGNMENT_STATUSES = {
  unassigned: "Unassigned",
  pending: "Pending trainer",
  accepted: "Accepted",
  rejected: "Declined",
} as const;
export type AssignmentStatus = keyof typeof ASSIGNMENT_STATUSES;

export const SERVICE_KINDS = {
  trainer_program: "Trainer-built program",
  trainer_coaching: "Monthly coaching",
} as const;
export type ServiceKind = keyof typeof SERVICE_KINDS;

export const APPROVAL_STATUSES = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
} as const;
export type ApprovalStatus = keyof typeof APPROVAL_STATUSES;

export const ORDER_EVENT_LABELS: Record<string, string> = {
  order_created: "Order placed",
  renewal_created: "Renewal placed",
  payment_submitted: "Payment confirmation submitted",
  payment_verified: "Payment verified",
  payment_rejected: "Payment rejected",
  payment_refunded: "Payment refunded",
  assignment_accepted: "Trainer accepted",
  assignment_rejected: "Trainer declined",
  trainer_reassigned: "Trainer reassigned",
  order_cancelled: "Order cancelled",
  order_completed: "Order completed",
};

/** Home route for each role. */
export const ROLE_HOME: Record<Role, string> = {
  customer: "/dashboard",
  trainer: "/trainer/dashboard",
  admin: "/admin/dashboard",
};
