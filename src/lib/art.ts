/**
 * The owner's own pictures on the Today page. They are private: the files live in KV (key "art:<slot>"), are served
 * only after logging in, and never go in this public repo. A slot without a picture falls back to the plain design.
 */
export const ART_SLOTS = ["hero", "habits", "done", "logo"] as const;
export type ArtSlot = (typeof ART_SLOTS)[number];
export const ART_PREFIX = "art:";
export const isArtSlot = (s: string): s is ArtSlot => (ART_SLOTS as readonly string[]).includes(s);
