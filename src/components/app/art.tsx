"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import type { ArtSlot } from "@/lib/art";

const ArtContext = createContext<ArtSlot[] | null>([]);

/** Knows which of the owner's pictures exist; null while that is still loading. Only wraps the logged-in app. */
export function ArtProvider({ children }: { children: React.ReactNode }) {
  const [slots, setSlots] = useState<ArtSlot[] | null>(null);
  useEffect(() => {
    api
      .art()
      .then(setSlots)
      .catch(() => setSlots([]));
  }, []);
  return <ArtContext value={slots}>{children}</ArtContext>;
}

/** true / false, or null while unknown (so the plain design doesn't flash first). */
export function useArt(slot: ArtSlot): boolean | null {
  const slots = useContext(ArtContext);
  return slots && slots.includes(slot);
}

/** Decoration only: the text beside it says everything, so screen readers skip it. */
export function Art({ slot, className }: { slot: ArtSlot; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- private and already small
  return <img src={`/api/art/${slot}`} alt="" draggable={false} className={className} />;
}
