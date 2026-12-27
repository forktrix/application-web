/**
 * Packs content/ and the list of docs pictures into server/generated/content.json,
 * which the server uses to fill an empty database and to bring in new text after
 * an update. Runs by itself before "npm run dev" and "npm run build".
 */
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { imageInfo } from "../server/docs/image.ts";

const root = join(import.meta.dirname, "..");
const read = (p: string) => readFileSync(join(root, p));
const hash = (...parts: (string | Buffer)[]) => parts.reduce((h, p) => h.update(p), createHash("sha256")).digest("hex");

const docs = (["pages", "updates"] as const).flatMap((kind) =>
  readdirSync(join(root, "content", kind)).filter((f) => /\.(md|html)$/.test(f)).sort().map((f) => {
    const text = read(`content/${kind}/${f}`).toString();
    return { kind, name: f.replace(/\.\w+$/, ""), ext: f.split(".").pop(), text, hash: hash(text) };
  }));
const pictures: Record<string, Record<string, object>> = {};
for (const file of readdirSync(join(root, "public/docs/assets/img")).sort().reverse()) {
  const m = /^(.+)-(light|dark)\.(webp|png)$/.exec(file);
  if (!m) continue;
  const { w, h } = imageInfo(read(`public/docs/assets/img/${file}`))!;
  (pictures[m[1]!] ??= {})[m[2]!] = { file, w, h };
}
const versions = Object.fromEntries(["docs.css", "docs.js"].map((f) => [`assets/${f}`, hash(read(`public/docs/assets/${f}`)).slice(0, 8)]));
const nav = JSON.parse(read("content/nav.json").toString());
// Pages are rebuilt after an update when any of this changes.
const code = readdirSync(join(root, "server/docs")).sort().map((f) => read(`server/docs/${f}`));
const data = { docs, nav, pictures, versions };
mkdirSync(join(root, "server/generated"), { recursive: true });
writeFileSync(join(root, "server/generated/content.json"), JSON.stringify({ release: hash(JSON.stringify(data), ...code).slice(0, 16), ...data }));
console.log(`content: ${docs.length} texts, ${Object.keys(pictures).length} pictures`);
