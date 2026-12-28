import { ART_PREFIX, isArtSlot } from "@/lib/art";
import { getEnv } from "@/lib/server/env";
import { api, notFound } from "@/lib/server/http";

/** One picture (always a JPEG). Behind the login, and never kept by a shared cache. */
export const GET = api<{ params: Promise<{ slot: string }> }>(async (_req, { params }) => {
  const { slot } = await params;
  const file = isArtSlot(slot) ? await (await getEnv()).BACKUPS.get(ART_PREFIX + slot, "arrayBuffer") : null;
  if (!file) return notFound();
  return new Response(file, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff" } });
});
