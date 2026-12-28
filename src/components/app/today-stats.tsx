"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/client/api";
import { useData } from "@/lib/client/use-data";
import { weekStart } from "@/lib/habits";
import { formatBahtShort } from "@/lib/money-types";
import { addDaysKey, formatDay } from "@/lib/time";
import { weekDays, weeklyHabitRates, weekSpending } from "@/lib/today-stats";
import { cn } from "@/lib/utils";

const weekday = (day: string) => formatDay(day, { weekday: "short" });
const percent = (r: number) => `${Math.round(r * 100)}%`;

/** The four number tiles at the top of Today. Each one is a plain count, with last week beside it. */
export function TodayStats({ today, done, total }: { today: string; done: number; total: number }) {
  const monday = weekStart(today);
  const tasks = useData(() => api.analytics("week"), [today]);
  const habits = useData(() => api.habits(), [today]);
  const money = useData(() => api.moneyCalendar(addDaysKey(monday, -7), addDaysKey(monday, 6)), [monday]);

  const taskDays = tasks.data?.days ?? weekDays(today).map((day) => ({ day, tasks: 0 }));
  const weeks = habits.data ? weeklyHabitRates(habits.data, today) : null;
  const thisWeek = weeks?.at(-1);
  const lastWeek = weeks?.at(-2);
  const spend = money.data ? weekSpending(money.data.days, today) : null;

  return (
    <section className="mb-3 grid grid-cols-2 gap-3 @3xl:grid-cols-4" aria-label="This week in numbers">
      <StatTile
        title="Tasks done"
        href="/app/todos"
        value={tasks.data ? String(tasks.data.tasks.completed) : tasks.error ? "–" : "…"}
        sub={tasks.data ? `${tasks.data.tasks.prevCompleted} last week` : tasks.error ? "Couldn't load" : " "}
        chart={(tip) => (
          <MiniBars
            color="var(--chart-1)"
            label="Tasks done on each day of this week"
            bars={taskDays.map((d) => ({ key: d.day, value: d.tasks, tip: `${weekday(d.day)}: ${d.tasks} done` }))}
            onTip={tip}
          />
        )}
      />
      <StatTile
        title="Habits kept"
        href="/app/habits"
        value={!weeks ? (habits.error ? "–" : "…") : thisWeek?.rate == null ? "–" : percent(thisWeek.rate)}
        sub={
          !weeks
            ? habits.error
              ? "Couldn't load"
              : " "
            : lastWeek?.rate != null
              ? `${percent(lastWeek.rate)} last week`
              : thisWeek?.rate != null
                ? `${thisWeek.done} of ${thisWeek.scheduled}`
                : "None yet"
        }
        chart={(tip) => (
          <Trend
            color="var(--chart-4)"
            label="Habits kept in each of the last 8 weeks"
            points={(weeks ?? []).map((w, i, all) => ({
              key: w.start,
              value: w.rate,
              tip: `${i === all.length - 1 ? "Now" : formatDay(w.start, { day: "numeric", month: "short" })}: ${w.rate === null ? "none" : percent(w.rate)}`,
            }))}
            onTip={tip}
          />
        )}
      />
      <StatTile
        title="Done today"
        value={total ? `${done} of ${total}` : "–"}
        sub={total ? (done === total ? "Everything is done" : `${total - done} left`) : "Nothing planned"}
        chart={() => <Gauge color="var(--chart-3)" value={total ? done / total : 0} />}
      />
      <StatTile
        title="Spent this week"
        href="/app/money"
        value={spend ? formatBahtShort(spend.total) : money.error ? "–" : "…"}
        sub={spend ? `${formatBahtShort(spend.lastWeek)} last week` : money.error ? "Money app unavailable" : " "}
        chart={(tip) => (
          <MiniBars
            color="var(--chart-2)"
            label="Money spent on each day of this week"
            bars={(spend?.perDay ?? weekDays(today).map((day) => ({ day, amount: 0 }))).map((d) => ({
              key: d.day,
              value: d.amount,
              tip: `${weekday(d.day)}: ${formatBahtShort(d.amount)}`,
            }))}
            onTip={tip}
          />
        )}
      />
    </section>
  );
}

type OnTip = (text: string | null) => void;

/** Pointing at (or tapping) a mark in the chart swaps the small line for that mark's own number. */
function StatTile({ title, href, value, sub, chart }: { title: string; href?: string; value: string; sub: string; chart: (tip: OnTip) => React.ReactNode }) {
  const [tip, setTip] = useState<string | null>(null);
  return (
    <div className="tile flex min-w-0 flex-col gap-3 px-4 py-4 sm:gap-5 sm:pl-[18px]">
      <h2 className="text-[15px] font-medium sm:text-[16px]">
        {href ? (
          <Link href={href} className="hover:text-brand">
            {title}
          </Link>
        ) : (
          title
        )}
      </h2>
      <div className="mt-auto flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-2">
        <div className="min-w-0">
          <p className="text-[27px] leading-none font-medium tracking-tight whitespace-nowrap tabular-nums sm:text-[31px]">{value}</p>
          <p className="mt-1.5 truncate text-[13px] text-muted-foreground tabular-nums">{tip ?? sub}</p>
        </div>
        {chart(setTip)}
      </div>
    </div>
  );
}

function MiniBars({ bars, color, label, onTip }: { bars: { key: string; value: number; tip: string }[]; color: string; label: string; onTip: OnTip }) {
  const max = Math.max(1, ...bars.map((b) => b.value));
  return (
    <div role="img" aria-label={`${label}. ${bars.map((b) => b.tip).join(", ")}`} className="flex h-12 w-full shrink-0 sm:h-14 sm:w-[74px]" onPointerLeave={() => onTip(null)}>
      {bars.map((b) => (
        <div key={b.key} className="flex flex-1 items-end px-[1.5px]" onPointerEnter={() => onTip(b.tip)} onPointerDown={() => onTip(b.tip)}>
          <div
            className={cn("w-full rounded-t-[4px] rounded-b-[2px] transition-[height] duration-500", !b.value && "bg-muted")}
            style={{
              height: b.value ? `${Math.max(14, (b.value / max) * 100)}%` : "14%",
              background: b.value ? `repeating-linear-gradient(135deg, #ffffff33 0 3px, transparent 3px 7px), ${color}` : undefined,
            }}
          />
        </div>
      ))}
    </div>
  );
}

function Trend({ points, color, label, onTip }: { points: { key: string; value: number | null; tip: string }[]; color: string; label: string; onTip: OnTip }) {
  const W = 96;
  const H = 56;
  const x = (i: number) => 6 + (i * (W - 12)) / Math.max(1, points.length - 1);
  const y = (v: number) => H - 6 - v * (H - 14);
  const known = points.flatMap((p, i) => (p.value === null ? [] : [{ x: x(i), y: y(p.value) }]));
  const line = known.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const last = known.at(-1);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}. ${points.map((p) => p.tip).join(", ")}`} className="h-12 w-[84px] shrink-0 overflow-visible sm:h-14 sm:w-[92px]" onPointerLeave={() => onTip(null)}>
      <line x1="2" x2={W - 2} y1={H - 2} y2={H - 2} className="stroke-border" strokeWidth="1" />
      {known.length > 1 && last && (
        <>
          <path d={`${line} L${last.x.toFixed(1)} ${H - 2} L${known[0].x.toFixed(1)} ${H - 2} Z`} fill={color} opacity="0.16" />
          <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {last && <circle cx={last.x} cy={last.y} r="4.5" fill={color} className="stroke-card" strokeWidth="2" />}
      {points.map((p, i) => (
        <rect key={p.key} x={x(i) - 6} y="0" width="12" height={H} fill="transparent" onPointerEnter={() => onTip(p.tip)} onPointerDown={() => onTip(p.tip)} />
      ))}
    </svg>
  );
}

function Gauge({ value, color }: { value: number; color: string }) {
  const arc = "M8 50 A40 40 0 0 1 88 50";
  return (
    <svg viewBox="0 0 96 56" aria-hidden className="h-12 w-[84px] shrink-0 sm:h-14 sm:w-[92px]">
      <path d={arc} fill="none" className="stroke-muted" strokeWidth="11" strokeLinecap="round" />
      {value > 0 && (
        <path d={arc} pathLength={100} fill="none" stroke={color} strokeWidth="11" strokeLinecap="round" strokeDasharray={`${value * 100} 200`} className="transition-[stroke-dasharray] duration-500" />
      )}
    </svg>
  );
}
