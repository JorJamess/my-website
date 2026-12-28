import "server-only";
import { getEnv } from "./env";

export const MESSAGE_TOPICS = ["internship", "freelance", "other"] as const;
export type MessageTopic = (typeof MESSAGE_TOPICS)[number];

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  topic: MessageTopic;
  body: string;
  lang: string;
  read: boolean;
  created_at: string;
};

type Row = Omit<ContactMessage, "read"> & { read: number; ip: string | null };
const toMessage = (r: Row): ContactMessage => ({
  id: r.id,
  name: r.name,
  email: r.email,
  topic: r.topic,
  body: r.body,
  lang: r.lang,
  read: !!r.read,
  created_at: r.created_at,
});

export async function listMessages(opts: { unreadOnly?: boolean; limit?: number } = {}) {
  const { DB } = await getEnv();
  const limit = Math.min(Math.max(opts.limit ?? 50, 1), 200);
  const { results } = await DB.prepare(
    `SELECT * FROM messages ${opts.unreadOnly ? "WHERE read = 0" : ""} ORDER BY created_at DESC LIMIT ${limit}`,
  ).all<Row>();
  const unread = await DB.prepare("SELECT COUNT(*) AS n FROM messages WHERE read = 0").first<{ n: number }>();
  return { messages: results.map(toMessage), unread: unread?.n ?? 0 };
}

export async function setMessageRead(id: string, read: boolean) {
  const { DB } = await getEnv();
  const r = await DB.prepare("UPDATE messages SET read = ? WHERE id = ?").bind(read ? 1 : 0, id).run();
  return (r.meta.changes ?? 0) > 0;
}

export async function deleteMessage(id: string) {
  const { DB } = await getEnv();
  const r = await DB.prepare("DELETE FROM messages WHERE id = ?").bind(id).run();
  return (r.meta.changes ?? 0) > 0;
}
