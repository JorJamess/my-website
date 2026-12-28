import { NextResponse } from "next/server";
import { ART_PREFIX, ART_SLOTS } from "@/lib/art";
import { getEnv } from "@/lib/server/env";
import { api } from "@/lib/server/http";

/** Which pictures exist. */
export const GET = api(async () => {
  const { keys } = await (await getEnv()).BACKUPS.list({ prefix: ART_PREFIX });
  const names = new Set(keys.map((k) => k.name));
  return NextResponse.json({ slots: ART_SLOTS.filter((s) => names.has(ART_PREFIX + s)) });
});
