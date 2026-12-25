/** The replacement habits offered in onboarding and the Vault. Minutes drive `minutesReclaimed`. */
export const HabitCatalog = [
  { id: "breathing_2", title: "2-Min Breathing", minutes: 2 },
  { id: "walk_15", title: "15-Min Walk", minutes: 15 },
  { id: "deep_work_25", title: "25-Min Deep Work", minutes: 25 },
  { id: "pushups_20", title: "20 Pushups", minutes: 3 },
  { id: "cold_water", title: "Cold Water", minutes: 2 },
  { id: "read_5", title: "Read 5 Pages", minutes: 10 },
] as const;

export type HabitId = (typeof HabitCatalog)[number]["id"];
export const REQUIRED_HABIT_COUNT = 3;
