"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Repeat } from "lucide-react";
import { toast } from "sonner";
import { api, notifyChanged } from "@/lib/client/api";
import { useData } from "@/lib/client/use-data";
import { layoutDay, minutesLabel } from "@/lib/calendar-layout";
import { COLOR_CLASSES, COLOR_HEX } from "@/lib/colors";
import { addDaysKey, eventDayRange, eventOnDay, formatDay, timeOf } from "@/lib/time";
import { weekDays } from "@/lib/today-stats";
import type { CalendarEvent } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { nowMinutes } from "./calendar-time-view";

const HOUR_H = 58; // px per hour
const HOURS = Array.from({ length: 24 }, (_, h) => h);

async function setDone(e: CalendarEvent, done: boolean) {
  try {
    await api.updateEvent(e.id, { done });
    notifyChanged();
  } catch (err) {
    toast.error(err instanceof Error ? err.message : "Couldn't update the event");
  }
}

function DoneBox({ event, className }: { event: CalendarEvent; className?: string }) {
  if (event.repeat_days) return <Repeat aria-label="Repeats" className={cn("size-3.5 shrink-0 opacity-60", className)} />;
  return (
    <Checkbox
      className={cn("shrink-0", className)}
      checked={event.done}
      onCheckedChange={(v) => setDone(event, v === true)}
      aria-label={event.done ? `Mark ${event.title} as not done` : `Mark ${event.title} as done`}
    />
  );
}

/** One week at a glance: pick a day, see its hours, tick or open an event, or click a free hour to add one. */
export function WeekCalendar({
  today,
  upcoming,
  onOpen,
  onNewAt,
}: {
  today: string;
  upcoming: CalendarEvent[];
  onOpen: (e: CalendarEvent) => void;
  onNewAt: (day: string, time: string) => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const day = picked ?? today;
  const week = weekDays(day);
  const { data, error } = useData(() => api.events(week[0], addDaysKey(week[6], 1)), [week[0]]);
  const events = data ?? [];
  const [now, setNow] = useState(nowMinutes);
  const scroller = useRef<HTMLDivElement>(null);

  const allDay = events.filter((e) => e.all_day && eventOnDay(e, day));
  const placed = layoutDay(events, day);
  const firstStart = placed.length ? Math.min(...placed.map((p) => p.startMin)) : null;

  useEffect(() => {
    const id = setInterval(() => setNow(nowMinutes()), 60_000);
    return () => clearInterval(id);
  }, []);

  // open at the day's first event, or around now, whichever comes first
  useEffect(() => {
    const around = day === today ? nowMinutes() : 9 * 60;
    const target = Math.min(firstStart ?? around, around) - 40;
    if (scroller.current) scroller.current.scrollTop = Math.max(0, (target / 60) * HOUR_H);
  }, [day, today, firstStart]);

  return (
    <section className="tile flex h-full min-w-0 flex-col overflow-hidden pt-4" aria-label="Calendar">
      <div className="flex items-center gap-1 px-5">
        <h2 className="text-[16px] font-medium">
          <Link href="/app/calendar" className="hover:text-brand">
            Calendar
          </Link>
        </h2>
        <span className="ml-auto mr-1 text-[13px] text-muted-foreground">{formatDay(day, { month: "long", year: "numeric" })}</span>
        {day !== today && (
          <Button variant="ghost" size="sm" onClick={() => setPicked(null)}>
            Today
          </Button>
        )}
        <Button variant="ghost" size="icon-sm" aria-label="Previous week" onClick={() => setPicked(addDaysKey(day, -7))}>
          <ChevronLeft />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="Next week" onClick={() => setPicked(addDaysKey(day, 7))}>
          <ChevronRight />
        </Button>
      </div>

      <div className="grid grid-cols-7 border-b px-3 pt-2 pb-2.5">
        {week.map((d) => {
          const colors = [...new Set(events.filter((e) => eventOnDay(e, d)).map((e) => e.color))].slice(0, 3);
          return (
            <button key={d} type="button" aria-pressed={d === day} aria-label={formatDay(d, { weekday: "long", day: "numeric", month: "long" })} onClick={() => setPicked(d)} className="group flex flex-col items-center gap-1 text-[12.5px] text-muted-foreground">
              <span
                className={cn(
                  "grid size-9 place-items-center rounded-[11px] text-[17px] font-medium text-foreground tabular-nums transition-colors",
                  d === day ? "bg-hero text-white" : "group-hover:bg-muted",
                  d === today && d !== day && "text-brand",
                )}
              >
                {Number(d.slice(8))}
              </span>
              {formatDay(d, { weekday: "short" })}
              <span className="flex h-1.5 gap-0.5" aria-hidden>
                {colors.map((c) => (
                  <i key={c} className="size-1.5 rounded-full" style={{ background: COLOR_HEX[c] }} />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      {error && <p className="px-5 py-2 text-[13px] text-destructive">{error}</p>}

      {allDay.length > 0 && (
        <ul className="space-y-1 border-b px-3 py-2">
          {allDay.map((e) => (
            <li key={`${e.id}:${e.start_at}`} className={cn("flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13.5px]", COLOR_CLASSES[e.color].chip, e.done && "opacity-60")}>
              <button type="button" onClick={() => onOpen(e)} className={cn("min-w-0 flex-1 truncate text-left font-medium", e.done && "line-through")}>
                {e.title}
              </button>
              <DoneBox event={e} />
            </li>
          ))}
        </ul>
      )}

      <div ref={scroller} className="relative h-[400px] flex-auto overflow-y-auto overscroll-contain" tabIndex={0} aria-label={`Hours of ${formatDay(day, { weekday: "long", day: "numeric", month: "long" })}`}>
        <div className="relative" style={{ height: HOUR_H * 24 }}>
          {HOURS.map((h) => {
            const label = `${String(h).padStart(2, "0")}:00`;
            return (
              <button
                key={h}
                type="button"
                tabIndex={-1}
                onClick={() => onNewAt(day, label)}
                aria-label={`Add an event at ${label}`}
                className="absolute inset-x-0 flex items-start border-b border-border/60 px-5 pt-1.5 text-[12px] text-muted-foreground tabular-nums transition-colors hover:bg-muted/40"
                style={{ top: h * HOUR_H, height: HOUR_H }}
              >
                {label}
              </button>
            );
          })}
          <div className="pointer-events-none absolute inset-y-0 right-3 left-[68px]">
            {placed.map((p) => {
              const e = p.event;
              const height = Math.max(27, ((p.endMin - p.startMin) / 60) * HOUR_H - 3);
              const small = height < 44;
              return (
                <div
                  key={`${e.id}:${e.start_at}`}
                  className={cn("absolute flex gap-2 overflow-hidden rounded-[10px] bg-card", e.done && "opacity-60")}
                  style={{ top: (p.startMin / 60) * HOUR_H + 1, height, left: `${(p.col / p.cols) * 100}%`, width: `calc(${100 / p.cols}% - 3px)` }}
                >
                  <div className={cn("pointer-events-auto flex min-w-0 flex-1 gap-2 px-2.5", small ? "items-center" : "items-start py-1.5", COLOR_CLASSES[e.color].chip)}>
                    <button type="button" onClick={() => onOpen(e)} className="h-full min-w-0 flex-1 text-left leading-tight" title={`${e.title}, ${minutesLabel(p.startMin)}–${minutesLabel(p.endMin)}`}>
                      <span className={cn("block truncate text-[13.5px] font-medium", e.done && "line-through")}>{e.title}</span>
                      {!small && (
                        <span className="block truncate text-[12px] tabular-nums opacity-80">
                          {minutesLabel(p.startMin)}–{minutesLabel(p.endMin)}
                          {e.location ? ` · ${e.location}` : ""}
                        </span>
                      )}
                    </button>
                    <DoneBox event={e} className={small ? undefined : "mt-0.5"} />
                  </div>
                </div>
              );
            })}
          </div>
          {day === today && (
            <div className="pointer-events-none absolute right-3 left-[62px] z-10 border-t-2 border-brand" style={{ top: (now / 60) * HOUR_H }}>
              <span className="absolute -top-[5px] -left-1 size-2 rounded-full bg-brand" />
            </div>
          )}
        </div>
      </div>

      {upcoming.length > 0 && (
        <div className="border-t px-5 pt-3 pb-2">
          <h3 className="text-[13px] text-muted-foreground">Up next</h3>
          <ul className="tile-list">
            {upcoming.slice(0, 3).map((e) => {
              const [s] = eventDayRange(e);
              return (
                <li key={`${e.id}:${e.start_at}`} className="border-t">
                  <button type="button" onClick={() => onOpen(e)} className="flex w-full items-center gap-2.5 py-2 text-left text-[14px] hover:text-brand">
                    <span className="size-2 shrink-0 rounded-full" style={{ background: COLOR_HEX[e.color] }} aria-hidden />
                    <span className={cn("min-w-0 flex-1 truncate", e.done && "line-through opacity-60")}>{e.title}</span>
                    <span className="shrink-0 text-[13px] text-muted-foreground tabular-nums">
                      {s === addDaysKey(today, 1) ? "Tomorrow" : `${formatDay(s, { weekday: "short" })} ${Number(s.slice(8))}`}
                      {e.all_day ? "" : `, ${timeOf(e.start_at)}`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
