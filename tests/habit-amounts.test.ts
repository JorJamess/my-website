import { beforeEach, describe, expect, it } from "vitest";
import * as repo from "@/lib/server/repo";
import { formatAmount, sumAmounts } from "@/lib/habits";
import { checkinSchema } from "@/lib/schemas";
import { addDaysKey, localDateKey } from "@/lib/time";
import { freshEnv } from "./helpers/env";

beforeEach(() => {
  freshEnv();
});
const today = localDateKey();
const start_date = addDaysKey(today, -20);
const study = () => repo.createHabit({ title: "Japanese", schedule_type: "daily", unit: "min", start_date });
const load = async (id: string) => (await repo.getHabitsOverview()).find((h) => h.id === id)!;

describe("habits that record a number", () => {
  it("adds up quick adds and marks the day done", async () => {
    const h = await study();
    await repo.setCheckin(h.id, { add: 15 });
    await repo.setCheckin(h.id, { add: 30 });
    const o = await load(h.id);
    expect(o.amounts).toMatchObject({ unit: "min", today: 45 });
    expect(o.stats.done_today).toBe(true);
    expect((await repo.getHabitsToday())[0].amounts?.today).toBe(45);
  });
  it("counts every tap, even at the same moment", async () => {
    const h = await study();
    await Promise.all([1, 2, 3, 4].map(() => repo.setCheckin(h.id, { add: 15 })));
    expect((await load(h.id)).amounts?.today).toBe(60);
  });
  it("sets an exact number, and 0 clears the day", async () => {
    const h = await study();
    await repo.setCheckin(h.id, { add: 30 });
    await repo.setCheckin(h.id, { amount: 20 });
    expect((await load(h.id)).amounts?.today).toBe(20);
    expect((await repo.setCheckin(h.id, { amount: 0 })).done).toBe(false);
    expect((await load(h.id)).stats.done_today).toBe(false);
  });
  it("keeps the number when the day is ticked again or gets a note", async () => {
    const h = await study();
    await repo.setCheckin(h.id, { amount: 40 });
    await repo.setCheckin(h.id, { done: true, note: "kanji" });
    expect((await load(h.id)).amounts?.today).toBe(40);
  });
  it("never goes past a whole day", async () => {
    const h = await study();
    await repo.setCheckin(h.id, { amount: 1430 });
    await repo.setCheckin(h.id, { add: 30 });
    expect((await load(h.id)).amounts?.today).toBe(1440);
  });
  it("leaves tick-only habits as they were, and refuses numbers for them", async () => {
    const h = await repo.createHabit({ title: "Gym", schedule_type: "daily" });
    await repo.setCheckin(h.id);
    const o = await load(h.id);
    expect(o.unit).toBeNull();
    expect(o.amounts).toBeNull();
    expect(o.stats.done_today).toBe(true);
    await expect(repo.setCheckin(h.id, { add: 15 })).rejects.toThrow(/unit/);
  });
  it("can switch an existing habit to minutes without losing its ticks", async () => {
    const h = await repo.createHabit({ title: "Japanese", schedule_type: "daily", start_date });
    await repo.setCheckin(h.id, { day: addDaysKey(today, -1) });
    await repo.updateHabit(h.id, { unit: "min" });
    await repo.updateHabit(h.id, { title: "Study Japanese" }); // other edits keep the unit
    const o = await load(h.id);
    expect(o.unit).toBe("min");
    expect(o.stats.current_streak).toBe(1);
    expect(o.amounts?.today).toBe(0);
  });
  it("shows the total in analytics", async () => {
    const h = await study();
    await repo.setCheckin(h.id, { amount: 25 });
    expect((await repo.getAnalytics()).habits.list[0].amount).toEqual({ unit: "min", total: 25, prev: 0 });
  });
});

describe("sumAmounts and formatAmount", () => {
  it("splits this week from last week on Monday", () => {
    const by = new Map([["2026-12-20", 5], ["2026-12-21", 30], ["2026-12-27", 15], ["2026-12-28", 45], ["2026-12-30", 60]]);
    expect(sumAmounts("min", by, "2026-12-30")).toEqual({ unit: "min", today: 60, week: 105, last_week: 45 });
  });
  it("reads naturally", () => {
    expect([0, 45, 60, 135].map((n) => formatAmount(n, "min"))).toEqual(["0 min", "45 min", "1 h", "2 h 15 min"]);
    expect([45, 60, 135].map((n) => formatAmount(n, "min", true))).toEqual(["45 min", "1h", "2h 15m"]);
    expect(formatAmount(6, "glasses")).toBe("6 glasses");
  });
  it("only takes sensible numbers", () => {
    expect(checkinSchema.safeParse({ add: 15, amount: 3 }).success).toBe(false);
    for (const bad of [{ add: 0 }, { add: -5 }, { amount: 1.5 }, { amount: 2000 }]) expect(checkinSchema.safeParse(bad).success).toBe(false);
  });
});
