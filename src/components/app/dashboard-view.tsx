"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, Loader2, Pin, Plus, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { api, notifyChanged } from "@/lib/client/api";
import { useData } from "@/lib/client/use-data";
import { eventDayRange, formatDay, localDateKey } from "@/lib/time";
import { formatBaht } from "@/lib/money-types";
import type { CalendarEvent, Summary, Todo } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Art, useArt } from "./art";
import { EventDialog } from "./event-dialog";
import { TodoItem, dueLabel } from "./todo-list";
import { GoalsToday } from "./goals-today";
import { HabitsHero } from "./habits-hero";
import { MessagesCard } from "./messages-card";
import { MoneyCard } from "./money-card";
import { Pupu } from "./pupu";
import { TodayStats } from "./today-stats";
import { WeekCalendar } from "./week-calendar";

function greeting() {
  const h = Number(new Date().toLocaleString("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Bangkok" }));
  if (h < 5) return "Up late, James?";
  if (h < 12) return "Good morning, James.";
  if (h < 17) return "Good afternoon, James.";
  return "Good evening, James.";
}

/** Today's progress from raw counts: events that can be ticked, habits due today, and tasks due today. */
function todayProgress(data: Summary, today: string) {
  const items = [...data.todayEvents.filter((e) => !e.repeat_days), ...data.habitsToday, ...data.todosFocus.filter((t) => t.due_date === today)];
  return { done: items.filter((i) => i.done).length, total: items.length };
}

export function DashboardView() {
  const { data, loading, error } = useData(() => api.summary(), []);
  const heroArt = useArt("hero");
  const doneArt = useArt("done");
  const [dialog, setDialog] = useState<{ open: boolean; event: CalendarEvent | null; date?: string; time?: string }>({ open: false, event: null });
  const openEvent = (event: CalendarEvent | null) => setDialog({ open: true, event });
  const { data: waiting } = useData(() => api.approvalCount().catch(() => 0), []);
  const today = data?.today ?? localDateKey();
  const progress = data ? todayProgress(data, today) : null;
  const attentionCount = data ? data.overdue.length + data.overdueTodos.length : 0;
  const allDone = !!progress && progress.total > 0 && progress.done === progress.total && attentionCount === 0;

  return (
    <div className="@container">
      <header
        className={cn(
          "flex flex-wrap items-end gap-x-6 gap-y-3",
          heroArt === false ? "pb-5" : "relative isolate mb-3 min-h-[190px] flex-col !items-start justify-center overflow-hidden rounded-[1.25rem] bg-black px-6 py-6 text-white @xl:min-h-[220px] @xl:px-7",
        )}
      >
        {heroArt && (
          <Art
            slot="hero"
            className="absolute top-1/2 right-0 -z-10 w-[62%] max-w-[440px] -translate-y-[54%] [mask-image:linear-gradient(90deg,transparent,#000_28%)] @xl:w-[46%]"
          />
        )}
        <div className={cn(heroArt !== false && "max-w-[58%]")}>
          <h1 className="text-[28px] leading-tight font-medium tracking-tight">{greeting()}</h1>
          <p className={cn("text-[15px]", heroArt === false ? "text-muted-foreground" : "text-white/75")}>{formatDay(today, { weekday: "long", day: "numeric", month: "long" })}</p>
        </div>
        <Button className={cn("h-9 px-4", heroArt === false ? "ml-auto" : "bg-white text-black hover:bg-white/85")} onClick={() => openEvent(null)}>
          <Plus /> New event
        </Button>
      </header>

      {!!waiting && (
        <Link href="/app/approvals" className="mb-3 flex items-center gap-2 rounded-[1.25rem] bg-brand-soft px-5 py-2.5 text-[14px] transition-colors hover:bg-brand-soft/70">
          <ShieldCheck className="size-4 shrink-0" strokeWidth={1.8} />
          <span>
            Claude is waiting for your OK on {waiting} change{waiting === 1 ? "" : "s"}.
          </span>
          <span className="ml-auto text-muted-foreground">Review</span>
        </Link>
      )}

      {error && <p className="mb-4 text-sm text-destructive">{error}</p>}

      <TodayStats today={today} done={progress?.done ?? 0} total={progress?.total ?? 0} />

      {/* phone: habits, tasks, calendar · tablet: tasks beside habits, calendar below · wide: three columns */}
      <div className="grid gap-3 @xl:grid-cols-2 @4xl:grid-cols-[1.1fr_1.4fr_0.88fr]">
        <div className="order-2 flex min-w-0 flex-col gap-3 @xl:order-1">
          {data && attentionCount > 0 && <NeedsAttention data={data} today={today} onOpenEvent={openEvent} />}
          <div className="tile grow px-5 py-4">
            <SectionLabel>
              Priority tasks
              <Link href="/app/todos" className="ml-auto font-normal hover:text-brand">
                See all{data?.counts.todosOpen ? ` (${data.counts.todosOpen})` : ""}
              </Link>
            </SectionLabel>
            {loading && !data ? (
              <Skeleton />
            ) : data?.todosFocus.length ? (
              <ul className="tile-list">
                {data.todosFocus.map((t) => (
                  <TodoItem key={t.id} todo={t} compact />
                ))}
              </ul>
            ) : (
              <Empty>
                Nothing due today.{" "}
                <Link href="/app/todos" className="font-medium text-brand underline-offset-4 hover:underline">
                  Open your list
                </Link>
              </Empty>
            )}
          </div>
          {data?.goalsActive.length ? <GoalsToday goals={data.goalsActive} /> : null}
        </div>

        <div className="order-3 min-w-0 @xl:col-span-2 @4xl:order-2 @4xl:col-span-1">
          <WeekCalendar today={today} upcoming={data?.upcoming ?? []} onOpen={openEvent} onNewAt={(date, time) => setDialog({ open: true, event: null, date, time })} />
        </div>

        <div className="order-1 flex min-w-0 flex-col gap-3 @xl:order-2 @4xl:order-3">
          <HabitsHero habits={data?.habitsToday ?? []} loading={loading && !data} />
          <section className="tile group/pupu flex grow items-center gap-3 px-5 py-4 @xl:flex-col @xl:justify-center @xl:text-center" aria-label="How today is going">
            {allDone && doneArt ? (
              <Art slot="done" className="motion-pop size-[84px] shrink-0 rounded-2xl object-cover object-[35%_30%]" />
            ) : (
            <Pupu
              size={72}
              day={Number(today.slice(8))}
              pose={allDone ? "cheer" : progress && progress.total === 0 ? "sleepy" : "happy"}
              className="motion-pop shrink-0"
              title={allDone ? "Pupu is cheering: everything today is done" : "Pupu"}
            />
            )}
            <p className="text-[14.5px]">{pupuLine(progress, attentionCount, allDone)}</p>
          </section>
        </div>
      </div>

      <MoreRow today={today} recentNotes={data?.recentNotes ?? []} />

      <EventDialog
        open={dialog.open}
        event={dialog.event}
        defaultDate={dialog.date ?? today}
        defaultTime={dialog.time}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
      />
    </div>
  );
}

function pupuLine(progress: { done: number; total: number } | null, late: number, allDone: boolean) {
  if (!progress) return " ";
  if (allDone) return "All done for today. Nice work!";
  if (progress.total === 0) return late ? `Nothing planned today, but ${late} thing${late === 1 ? " is" : "s are"} late.` : "Nothing planned today. Enjoy it.";
  const left = progress.total - progress.done;
  if (left === 0) return `Today is done. ${late} late thing${late === 1 ? "" : "s"} to go.`;
  return progress.done === 0 ? `${left} thing${left === 1 ? "" : "s"} to do today. Pick an easy one first.` : `${left} left today. Keep going!`;
}

/** Overdue tasks and events in one calm box, each tickable. Only shown when there is something. */
function NeedsAttention({ data, today, onOpenEvent }: { data: Summary; today: string; onOpenEvent: (e: CalendarEvent) => void }) {
  const [all, setAll] = useState(false);
  type Item = { key: string; node: React.ReactNode };
  const items: Item[] = [
    ...data.overdueTodos.map((t: Todo) => ({
      key: `t${t.id}`,
      node: (
        <div className="flex items-center gap-3 py-1.5">
          <Checkbox
            checked={t.done}
            onCheckedChange={async (v) => {
              try {
                await api.updateTodo(t.id, { done: v === true });
                notifyChanged();
              } catch (err) {
                toast.error(err instanceof Error ? err.message : "Couldn't update the task");
              }
            }}
            aria-label={`Mark ${t.title} as done`}
          />
          <span className="min-w-0 flex-1 truncate text-[14.5px]">{t.title}</span>
          <span className="shrink-0 text-[12.5px] text-destructive tabular-nums">
            {t.priority >= 3 ? "High · " : ""}due {dueLabel(t.due_date ?? today, today).toLowerCase()}
          </span>
        </div>
      ),
    })),
    ...data.overdue.map((e) => ({
      key: `e${e.id}`,
      node: (
        <div className="flex items-center gap-3 py-1.5">
          <Checkbox
            checked={e.done}
            onCheckedChange={async (v) => {
              try {
                await api.updateEvent(e.id, { done: v === true });
                notifyChanged();
              } catch (err) {
                toast.error(err instanceof Error ? err.message : "Couldn't update the event");
              }
            }}
            aria-label={`Mark ${e.title} as done`}
          />
          <button type="button" onClick={() => onOpenEvent(e)} className="min-w-0 flex-1 truncate text-left text-[14.5px] hover:underline">
            {e.title}
          </button>
          <span className="shrink-0 text-[12.5px] text-destructive tabular-nums">event, {formatDay(eventDayRange(e)[0], { month: "short", day: "numeric" })}</span>
        </div>
      ),
    })),
  ];
  const shown = all ? items : items.slice(0, 3);
  return (
    <section className="tile px-5 py-4" aria-label="Needs attention">
      <h2 className="mb-1 text-[13.5px] font-medium text-destructive">Needs attention · {items.length}</h2>
      <ul>
        {shown.map((i) => (
          <li key={i.key}>{i.node}</li>
        ))}
      </ul>
      {items.length > 3 && (
        <button type="button" onClick={() => setAll((v) => !v)} className="mt-1 text-[12.5px] text-muted-foreground hover:text-foreground">
          {all ? "Show fewer" : `Show ${items.length - 3} more`}
        </button>
      )}
    </section>
  );
}

type MoreKey = "money" | "messages" | "note";

/** Money, the quick note and any leftover messages, folded into small cards that open on click. */
function MoreRow({ today, recentNotes }: { today: string; recentNotes: Summary["recentNotes"] }) {
  const [open, setOpen] = useState<MoreKey | null>(null);
  const money = useData(() => api.moneySummary(), []);
  const messages = useData(() => api.messages().catch(() => null), []);
  const unread = messages.data?.unread ?? 0;
  const hasMessages = (messages.data?.messages.length ?? 0) > 0;

  const tiles: { key: MoreKey; label: string; value: string; muted?: boolean }[] = [
    {
      key: "money",
      label: "Money this month",
      value: money.error ? "Unavailable" : money.data ? `${formatBaht(money.data.net)} left` : "…",
      muted: !!money.error,
    },
    // old contact-form messages: the form is gone, so this only shows while there are some left to read
    ...(hasMessages ? [{ key: "messages" as const, label: "Messages", value: unread ? `${unread} new` : "All read" }] : []),
    { key: "note", label: "Quick note", value: "Write something…", muted: true },
  ];

  return (
    <section className="mt-3" aria-label="More">
      <div className={cn("grid gap-3", hasMessages ? "grid-cols-3" : "grid-cols-2")}>
        {tiles.map((t) => (
          <button
            key={t.key}
            type="button"
            aria-expanded={open === t.key}
            onClick={() => setOpen((o) => (o === t.key ? null : t.key))}
            className={cn(
              "tile border border-transparent px-5 py-3.5 text-left transition-colors hover:border-input",
              open === t.key && "border-foreground/40",
            )}
          >
            <span className="flex items-center justify-between text-[11.5px] text-muted-foreground">
              {t.label}
              <ChevronDown className={cn("size-3.5 transition-transform", open === t.key && "rotate-180")} />
            </span>
            <span className={cn("mt-0.5 block truncate text-[15px] font-medium", t.muted && "font-normal text-muted-foreground")}>{t.value}</span>
          </button>
        ))}
      </div>

      {open === "money" && (
        <div className="motion-fade mt-3">
          <MoneyCard />
        </div>
      )}
      {open === "messages" && hasMessages && (
        <div className="motion-fade mt-3">
          <MessagesCard />
        </div>
      )}
      {open === "note" && (
        <div className="motion-fade mt-3 grid items-start gap-3 md:grid-cols-2">
          <QuickNote today={today} />
          <div className="tile px-5 py-4">
            <SectionLabel>
              Recent notes
              <Link href="/app/notes" className="ml-auto font-normal hover:text-brand">
                See all
              </Link>
            </SectionLabel>
            {recentNotes.length ? (
              <ul>
                {recentNotes.map((n) => (
                  <li key={n.id} className="border-t">
                    <Link href={`/app/notes?id=${n.id}`} className="block py-2.5 transition-colors hover:bg-muted/40">
                      <span className="flex items-center gap-1.5 text-[15px]">
                        {n.pinned && <Pin className="size-3 shrink-0 text-muted-foreground" />}
                        <span className="truncate">{n.title}</span>
                      </span>
                      {n.content && <span className="line-clamp-1 text-[13.5px] text-muted-foreground">{n.content}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No notes yet. Write one in the quick note.</Empty>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function QuickNote({ today }: { today: string }) {
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);

  async function save() {
    const text = content.trim();
    if (!text) return;
    setSaving(true);
    try {
      await api.createNote({ title: text.split("\n")[0].slice(0, 80), content: text, note_date: today });
      setContent("");
      toast.success("Note saved");
      notifyChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save the note");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="group/pupu relative tile px-5 pt-4 pb-3">
      <Pupu pose="write" size={44} className="pointer-events-none absolute -top-7 right-3" />
      <Textarea
        aria-label="Quick note"
        placeholder="Write something down…"
        rows={3}
        className="min-h-[72px] resize-none border-0 bg-card p-0 text-[15px] shadow-none focus-visible:ring-0 dark:bg-transparent"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            save();
          }
        }}
      />
      <div className="flex items-center justify-between pt-1">
        <span className="text-xs text-muted-foreground" title="⌘/Ctrl + Enter to save">First line is the title</span>
        <Button size="sm" variant={content.trim() ? "default" : "ghost"} className="" onClick={save} disabled={saving || !content.trim()}>
          {saving && <Loader2 className="animate-spin" />}
          Save note
        </Button>
      </div>
    </div>
  );
}

function SectionLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h2 className={cn("mb-3 flex items-center text-[16px] font-medium [&>a]:text-[13px] [&>a]:text-muted-foreground [&>span]:text-[13px] [&>span]:text-muted-foreground", className)}>{children}</h2>;
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-2 text-[15px] text-muted-foreground">{children}</p>;
}

function Skeleton() {
  return (
    <div className="space-y-4">
      {[0, 1].map((i) => (
        <div key={i} className="h-11 animate-pulse rounded-[1.25rem] bg-card/60" />
      ))}
    </div>
  );
}
