import { beforeEach, describe, expect, it, vi } from "vitest";
import { freshEnv } from "./helpers/env";

let cookieValue: string | undefined;
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (n: string) => (n === "mw_session" && cookieValue ? { value: cookieValue } : undefined) }),
}));

import { GET as LIST } from "@/app/api/art/route";
import { GET } from "@/app/api/art/[slot]/route";
import { createSessionToken } from "@/lib/server/auth";

const picture = new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3]);
const store = new Map<string, ArrayBuffer>();
const kv = {
  list: async ({ prefix }: { prefix: string }) => ({ keys: [...store.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })) }),
  get: async (k: string) => store.get(k) ?? null,
};
const req = () => new Request("https://site.test/api/art");
const at = (slot: string) => ({ params: Promise.resolve({ slot }) });

beforeEach(async () => {
  store.clear();
  store.set("art:hero", picture.buffer).set("backup:2026", picture.buffer);
  freshEnv({ SESSION_SECRET: "s".repeat(32), BACKUPS: kv });
  cookieValue = (await createSessionToken()).token;
});

describe("the owner's pictures", () => {
  it("lists only the pictures that exist", async () => {
    expect(await (await LIST(req(), {})).json()).toEqual({ slots: ["hero"] });
  });
  it("serves the exact file, for this browser only", async () => {
    const r = await GET(req(), at("hero"));
    expect(new Uint8Array(await r.arrayBuffer())).toEqual(picture);
    expect(r.headers.get("cache-control")).toContain("private");
  });
  it("needs a login", async () => {
    cookieValue = undefined;
    expect((await LIST(req(), {})).status).toBe(401);
    expect((await GET(req(), at("hero"))).status).toBe(401);
  });
  it("can't be used to read anything else in the store", async () => {
    for (const s of ["habits", "backup:2026", "../backup:2026"]) expect((await GET(req(), at(s))).status).toBe(404);
  });
});
