"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { formatAmount } from "@/lib/habits";
import { localDateKey } from "@/lib/time";
import { ringSegments } from "@/lib/today-stats";
import type { HabitToday } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Art, useArt } from "./art";
import { AmountRow, recordCheckin } from "./habit-amount";

/** The blue tile on Today (black when the owner has a picture for it): one ring segment per habit due today, and a button to tick each one. */
export function HabitsHero({ habits, loading }: { habits: HabitToday[]; loading?: boolean }) {
  const done = habits.filter((h) => h.done).length;
  const art = useArt("habits");

  return (
    <section
      className={cn("relative isolate flex flex-col overflow-hidden rounded-[1.25rem] p-5 text-white [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-white", art === false ? "bg-hero" : "bg-black")}
      aria-label="Habits today"
    >
      {art && <Art slot="habits" className="absolute top-11 -right-3 -z-10 h-[190px] @max-xl:right-6" />}
      <h2 className="flex items-baseline justify-between text-[16px] font-medium">
        Habits today
        <Link href="/app/habits" className="text-[13px] font-normal hover:underline">
          See all
        </Link>
      </h2>

      {habits.length ? (
        <>
          <div className={cn("relative my-4 w-full", art === false ? "mx-auto max-w-[150px]" : "mt-10 mb-12 max-w-[96px]")}>
            <svg viewBox="0 0 160 160" className="block w-full" aria-hidden>
              {ringSegments(habits.length).map((d, i) => (
                <path key={i} d={d} fill="none" stroke="#fff" strokeOpacity={i < done ? 1 : 0.28} strokeWidth="13" strokeLinecap="round" className="transition-[stroke-opacity] duration-300" />
              ))}
            </svg>
            <p className={cn("absolute inset-0 grid place-items-center font-medium tracking-tight tabular-nums", art === false ? "text-[30px]" : "text-[26px]")} aria-label={`${done} of ${habits.length} habits done`}>
              {done}/{habits.length}
            </p>
          </div>
          <ul className="mt-auto space-y-1.5">
            {habits.map((h) =>
              h.amounts ? (
                <li key={h.id} className="rounded-xl bg-white/15 px-3 py-2">
                  <p className="flex items-center gap-2.5 text-[14px] font-medium">
                    <Mark done={h.done} />
                    <span className="min-w-0 flex-1 truncate">{h.title}</span>
                    <Streak n={h.current_streak} />
                  </p>
                  <div className="mt-1">
                    <AmountRow habitId={h.id} title={h.title} unit={h.amounts.unit} day={localDateKey()} value={h.amounts.today} onBlue />
                  </div>
                  <p className="mt-1 text-[12px] tabular-nums">{formatAmount(h.amounts.week, h.amounts.unit)} this week</p>
                </li>
              ) : (
                <li key={h.id}>
                  <button
                    type="button"
                    aria-pressed={h.done}
                    onClick={() => recordCheckin(h.id, { day: localDateKey(), done: !h.done })}
                    className={cn(
                      "flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[14px] font-medium transition-colors active:scale-[0.98]",
                      h.done ? "bg-white text-[#111214]" : "bg-white/15 hover:bg-white/25",
                    )}
                  >
                    <Mark done={h.done} dark />
                    <span className="min-w-0 flex-1 truncate">{h.title}</span>
                    <Streak n={h.current_streak} />
                  </button>
                </li>
              ),
            )}
          </ul>
        </>
      ) : (
        <p className={cn("mt-2 text-[14.5px]", art && "min-h-[170px] max-w-[45%]")}>
          {loading ? (
            "Loading…"
          ) : (
            <>
              No habits due today.{" "}
              <Link href="/app/habits" className="font-medium underline underline-offset-4">
                Add a habit
              </Link>
            </>
          )}
        </p>
      )}
    </section>
  );
}

function Mark({ done, dark }: { done: boolean; dark?: boolean }) {
  return (
    <span className={cn("grid size-[18px] shrink-0 place-items-center rounded-full border-[1.5px]", !done ? "border-white/80" : dark ? "border-hero bg-hero text-white" : "border-white bg-white text-hero")} aria-hidden>
      {done && <Check className="size-3" strokeWidth={3} />}
    </span>
  );
}

function Streak({ n }: { n: number }) {
  if (n < 1) return null;
  return (
    <span className="shrink-0 text-[12px] font-normal tabular-nums" title={`${n} in a row`} aria-label={`${n} in a row`}>
      ×{n}
    </span>
  );
}
