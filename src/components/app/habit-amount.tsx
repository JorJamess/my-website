"use client";

import { useState } from "react";
import { toast } from "sonner";
import { api, notifyChanged } from "@/lib/client/api";
import { formatAmount, MAX_AMOUNT, quickAdds } from "@/lib/habits";
import type { CheckinInput } from "@/lib/schemas";
import { cn } from "@/lib/utils";

export async function recordCheckin(id: string, input: CheckinInput) {
  try {
    await api.checkin(id, input);
    notifyChanged();
  } catch (err) {
    toast.error(err instanceof Error ? err.message : "Couldn't save the check-in");
  }
}

/** The number recorded for one day (click it to type another), with quick-add buttons beside it. */
export function AmountRow({ habitId, title, unit, day, value, onBlue }: { habitId: string; title: string; unit: string; day: string; value: number; onBlue?: boolean }) {
  const [draft, setDraft] = useState<string | null>(null);

  function save() {
    if (draft === null) return;
    setDraft(null);
    const n = Number(draft);
    if (draft.trim() === "" || !Number.isInteger(n) || n < 0 || n > MAX_AMOUNT) {
      toast.error(`Enter a whole number from 0 to ${MAX_AMOUNT}`);
      return;
    }
    if (n !== value) void recordCheckin(habitId, { day, amount: n });
  }

  const word = unit === "min" ? "minutes" : unit;
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      {draft === null ? (
        <button
          type="button"
          onClick={() => setDraft(String(value))}
          aria-label={`${title}: ${formatAmount(value, unit)}. Change`}
          title="Click to change"
          className={cn("min-w-0 truncate rounded-md py-1 text-left text-[17px] font-medium tabular-nums underline decoration-dotted decoration-1 underline-offset-4", onBlue ? "decoration-white/60" : "decoration-input hover:text-brand")}
        >
          {formatAmount(value, unit, onBlue)}
        </button>
      ) : (
        <input
          autoFocus
          inputMode="numeric"
          aria-label={`${title}, ${word}`}
          value={draft}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") setDraft(null);
          }}
          className="h-9 w-16 rounded-lg border border-input bg-card px-2 text-[16px] text-foreground tabular-nums"
        />
      )}
      <span className="ml-auto flex shrink-0 gap-1.5">
        {quickAdds(unit).map((n) => (
          <button
            key={n}
            type="button"
            disabled={value >= MAX_AMOUNT}
            onClick={() => recordCheckin(habitId, { day, add: n })}
            aria-label={`Add ${n} ${word} to ${title}`}
            className={cn(
              "h-9 min-w-10 rounded-[10px] px-2 text-[13.5px] font-medium tabular-nums transition-[background-color,transform] active:scale-[0.96] disabled:opacity-50",
              onBlue ? "bg-white text-[#111214] hover:bg-white/90" : "bg-muted hover:bg-input",
            )}
          >
            +{n}
          </button>
        ))}
      </span>
    </div>
  );
}
