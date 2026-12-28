import { habitPeriodStats, rate } from "./analytics";
import { weekStart } from "./habits";
import { addDaysKey } from "./time";
import type { HabitOverview } from "./types";

/** The Monday to Sunday week that contains `day`. */
export function weekDays(day: string): string[] {
  const start = weekStart(day);
  return Array.from({ length: 7 }, (_, i) => addDaysKey(start, i));
}

export type WeekRate = { start: string; done: number; scheduled: number; rate: number | null };

/**
 * How many scheduled habits were kept in each of the last `weeks` weeks, oldest first, this week last.
 * Same counting as Insights: today only counts once it is ticked. Weeks with nothing scheduled have a null rate.
 */
export function weeklyHabitRates(
  habits: Pick<HabitOverview, "schedule_type" | "weekdays" | "interval_days" | "start_date" | "history">[],
  today: string,
  weeks = 8,
): WeekRate[] {
  const doneDays = habits.map((h) => new Set(h.history.filter((d) => d.state === "done").map((d) => d.day)));
  const thisWeek = weekStart(today);
  return Array.from({ length: weeks }, (_, i) => {
    const start = addDaysKey(thisWeek, (i - weeks + 1) * 7);
    let done = 0;
    let scheduled = 0;
    habits.forEach((h, n) => {
      const s = habitPeriodStats(h, doneDays[n], start, addDaysKey(start, 6), today);
      done += s.done;
      scheduled += s.scheduled;
    });
    return { start, done, scheduled, rate: rate(done, scheduled) };
  });
}

/** Money spent on each day of this week, with the totals for this week and the whole of last week. */
export function weekSpending(days: { date: string; expense: number }[], today: string) {
  const byDay = new Map(days.map((d) => [d.date, d.expense]));
  const week = weekDays(today);
  const perDay = week.map((day) => ({ day, amount: byDay.get(day) ?? 0 }));
  const sum = (keys: string[]) => keys.reduce((n, d) => n + (byDay.get(d) ?? 0), 0);
  return { perDay, total: sum(week), lastWeek: sum(week.map((d) => addDaysKey(d, -7))) };
}

/** SVG paths for a ring of `n` equal segments, clockwise from the top. */
export function ringSegments(n: number, r = 64, center = 80, gapDeg = 14): string[] {
  if (n < 1) return [];
  const gap = Math.min(gapDeg, 360 / n / 2);
  const at = (deg: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return `${(center + r * Math.cos(a)).toFixed(2)} ${(center + r * Math.sin(a)).toFixed(2)}`;
  };
  return Array.from({ length: n }, (_, i) => {
    const from = (360 / n) * i + gap / 2;
    const to = (360 / n) * (i + 1) - gap / 2;
    return `M${at(from)} A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${at(to)}`;
  });
}
