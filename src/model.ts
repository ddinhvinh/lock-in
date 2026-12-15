import { z } from "zod";

export const slots = ["main", "side", "light"] as const;
export const labels = {
  main: "Việc chính",
  side: "Việc phụ",
  light: "Việc nhẹ",
};
export const minutes = z.int().min(1).max(600);
const position = z.int32().nullable();
const settings = z.object({
  eveningStartHour: z.int().min(0).max(23),
  eveningStartMinute: z.int().min(0).max(59).default(0),
  defaultDurations: z.object({ main: minutes, side: minutes, light: minutes }),
  breakMinutes: minutes,
  soundEnabled: z.boolean(),
  alwaysOnTop: z.boolean(),
  autostart: z.boolean(),
  windowPosition: z.object({ x: position, y: position }),
});
const task = z.object({
  slot: z.enum(slots),
  title: z.string(),
  plannedMinutes: minutes,
  actualMinutes: z.number().nonnegative(),
  actualMs: z.number().nonnegative().optional(),
  status: z.enum(["pending", "doing", "done", "carried", "dropped"]),
});
const clock = z.object({
  budgetMs: z.number().positive(),
  endsAt: z.number().nullable(),
  remainingMs: z.number().nonnegative(),
});
const day = z
  .object({
    status: z.enum(["planned", "in_progress", "done", "rest", "skipped"]),
    tasks: z.array(task).max(3),
    noteForTomorrow: z.string().default(""),
    startedAt: z.string().nullish(),
    endedAt: z.string().nullish(),
    promptedAt: z.number().optional(),
    planning: z.boolean().optional(),
    summary: z.boolean().optional(),
    active: z.int().min(0).max(2).optional(),
    timer: clock.optional(),
    breakUntil: z.number().optional(),
  })
  .refine(
    (d) => !d.planning || (d.status === "planned" && d.tasks.length === 3),
  )
  .refine(
    (d) =>
      d.status !== "in_progress" ||
      (d.active !== undefined &&
        !!d.tasks[d.active] &&
        ((d.timer !== undefined && d.breakUntil === undefined) ||
          (d.timer === undefined && d.breakUntil !== undefined))),
  );
export const schema = z.object({
  version: z.literal(1),
  settings,
  recurringSuggestions: z.array(z.string()),
  days: z.record(z.iso.date(), day),
});
export type Data = z.infer<typeof schema>;
export type Settings = z.infer<typeof settings>;
export type Day = z.infer<typeof day>;
export type Task = z.infer<typeof task>;
export type Timer = z.infer<typeof clock>;
export function defaults(): Data {
  return {
    version: 1,
    settings: {
      eveningStartHour: 17,
      eveningStartMinute: 0,
      defaultDurations: { main: 90, side: 45, light: 15 },
      breakMinutes: 5,
      soundEnabled: true,
      alwaysOnTop: true,
      autostart: true,
      windowPosition: { x: null, y: null },
    },
    recurringSuggestions: [],
    days: {},
  };
}
