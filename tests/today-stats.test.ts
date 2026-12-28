import { describe, expect, it } from "vitest";
import { buildHistory } from "@/lib/habits";
import { ringSegments, weekDays, weeklyHabitRates, weekSpending } from "@/lib/today-stats";
import type { Habit } from "@/lib/types";

type S = Pick<Habit, "schedule_type" | "weekdays" | "interval_days" | "start_date">;
const today = "2026-12-30"; // Wednesday
const habit = (s: S, done: string[]) => ({ ...s, history: buildHistory(s, new Set(done), today) });
const daily: S = { schedule_type: "daily", weekdays: null, interval_days: null, start_date: "2026-12-21" };

describe("weekDays", () => {
  it("runs Monday to Sunday, also across a year", () => {
    expect(weekDays(today)[0]).toBe("2026-12-28");
    expect(weekDays(today)[6]).toBe("2027-01-03");
    expect(weekDays("2027-01-03")).toEqual(weekDays(today)); // Sunday still belongs to the week that began on Monday
  });
});

describe("weeklyHabitRates", () => {
  it("puts this week last and leaves today out until it is ticked", () => {
    const w = weeklyHabitRates([habit(daily, ["2026-12-21", "2026-12-22", "2026-12-28"])], today);
    expect(w).toHaveLength(8);
    expect(w[7]).toEqual({ start: "2026-12-28", done: 1, scheduled: 2, rate: 0.5 });
    expect(w[6]).toEqual({ start: "2026-12-21", done: 2, scheduled: 7, rate: 2 / 7 });
  });
  it("has no rate for weeks before the habit began, or without habits", () => {
    expect(weeklyHabitRates([habit(daily, [])], today)[0].rate).toBeNull();
    expect(weeklyHabitRates([], today).every((w) => w.rate === null)).toBe(true);
  });
  it("ignores a tick on a day the habit wasn't planned, like Insights does", () => {
    const mondays: S = { ...daily, schedule_type: "weekdays", weekdays: [1] };
    const w = weeklyHabitRates([habit(mondays, ["2026-12-28", "2026-12-29"])], today);
    expect(w[7]).toMatchObject({ done: 1, scheduled: 1 });
  });
});

describe("weekSpending", () => {
  it("adds up this week and last week apart, and fills days without spending with 0", () => {
    const s = weekSpending(
      [
        { date: "2026-12-20", expense: 999 }, // two weeks back
        { date: "2026-12-21", expense: 100 },
        { date: "2026-12-27", expense: 50 },
        { date: "2026-12-28", expense: 40 },
        { date: "2026-12-30", expense: 60 },
      ],
      today,
    );
    expect(s.total).toBe(100);
    expect(s.lastWeek).toBe(150);
    expect(s.perDay.map((d) => d.amount)).toEqual([40, 0, 60, 0, 0, 0, 0]);
  });
});

describe("ringSegments", () => {
  it("draws one arc per habit, even for one or very many", () => {
    expect(ringSegments(0)).toEqual([]);
    expect(ringSegments(1)[0]).toContain(" 0 1 1 "); // a single habit is the long way round
    expect(ringSegments(5)).toHaveLength(5);
    expect(ringSegments(60).join()).not.toContain("NaN");
  });
});
