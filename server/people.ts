/** Who has an account, and who may edit the docs. For owners only. */
import { owners } from "./auth.ts";
import { DocError } from "./docs/md.ts";
import type { Env } from "./env.ts";

export async function people(env: Env, find: string) {
  const like = `%${find.trim().toLowerCase().replace(/[\\%_]/g, "\\$&")}%`;
  const [list, total] = await env.DB.batch<any>([
    env.DB.prepare(`SELECT id, name, email, role, emailVerified AS confirmed, createdAt AS joined FROM user WHERE lower(email) LIKE ?1 ESCAPE '\\' OR lower(name) LIKE ?1 ESCAPE '\\' ORDER BY role IS NULL, createdAt DESC LIMIT 100`).bind(like),
    env.DB.prepare("SELECT count(*) AS n FROM user"),
  ]);
  return { total: total!.results[0].n as number, people: list!.results.map((p: any) => ({ ...p, confirmed: !!p.confirmed, role: owners(env).includes(p.email.toLowerCase()) ? "owner" : (p.role ?? "reader") })) };
}

export async function setEditor(env: Env, id: string, editor: boolean) {
  // Only a confirmed address, so that nobody can be made an editor under another person's name.
  const done = await env.DB.prepare("UPDATE user SET role = ?, updatedAt = ? WHERE id = ? AND (emailVerified = 1 OR ? = 0)").bind(editor ? "editor" : null, new Date().toISOString(), id, editor ? 1 : 0).run();
  if (!done.meta.changes) throw new DocError("That person has not confirmed their email address yet.");
  return {};
}
