"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { api, notifyChanged } from "@/lib/client/api";
import { localDateKey } from "@/lib/time";
import { ringSegments } from "@/lib/today-stats";
import type { HabitToday } from "@/lib/types";
import { cn } from "@/lib/utils";

/** The blue tile on Today: one ring segment per habit due today, and a button to tick each one. */
export function HabitsHero({ habits, loading }: { habits: HabitToday[]; loading?: boolean }) {
  const done = habits.filter((h) => h.done).length;

  async function tick(h: HabitToday) {
    try {
      await api.checkin(h.id, { day: localDateKey(), done: !h.done });
      notifyChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save the check-in");
    }
  }

  return (
    <section className="flex flex-col rounded-[1.25rem] bg-hero p-5 text-white [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-white" aria-label="Habits today">
      <h2 className="flex items-baseline justify-between text-[16px] font-medium">
        Habits today
        <Link href="/app/habits" className="text-[13px] font-normal hover:underline">
          See all
        </Link>
      </h2>

      {habits.length ? (
        <>
          <div className="relative mx-auto my-4 w-full max-w-[150px]">
            <svg viewBox="0 0 160 160" className="block w-full" aria-hidden>
              {ringSegments(habits.length).map((d, i) => (
                <path key={i} d={d} fill="none" stroke="#fff" strokeOpacity={i < done ? 1 : 0.28} strokeWidth="13" strokeLinecap="round" className="transition-[stroke-opacity] duration-300" />
              ))}
            </svg>
            <p className="absolute inset-0 grid place-items-center text-[30px] font-medium tracking-tight tabular-nums" aria-label={`${done} of ${habits.length} habits done`}>
              {done}/{habits.length}
            </p>
          </div>
          <ul className="mt-auto space-y-1.5">
            {habits.map((h) => (
              <li key={h.id}>
                <button
                  type="button"
                  aria-pressed={h.done}
                  onClick={() => tick(h)}
                  className={cn(
                    "flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[14px] font-medium transition-colors active:scale-[0.98]",
                    h.done ? "bg-white text-[#111214]" : "bg-white/15 hover:bg-white/25",
                  )}
                >
                  <span className={cn("grid size-[18px] shrink-0 place-items-center rounded-full border-[1.5px]", h.done ? "border-hero bg-hero text-white" : "border-white/80")} aria-hidden>
                    {h.done && <Check className="size-3" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{h.title}</span>
                  {h.current_streak > 0 && (
                    <span className="shrink-0 text-[12px] font-normal tabular-nums" title={`${h.current_streak} in a row`} aria-label={`${h.current_streak} in a row`}>
                      ×{h.current_streak}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-2 text-[14.5px]">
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
