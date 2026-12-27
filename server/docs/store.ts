/**
 * Drafts, publishing, earlier versions and pictures, kept in the database.
 *
 * Publishing builds every page first. If anything is wrong, nothing changes
 * and the writer is told what to fix.
 */
import type { Env } from "../env.ts";
import content from "../generated/content.json";
import { build, dump, header, KINDS, navName, order, parse, render, updateHtml, type Built, type Doc, type Ext, type Group, type Kind, type Pictures, type Source } from "./build.ts";
import { imageInfo } from "./image.ts";
import { DocError, slug } from "./md.ts";

export class Conflict extends DocError {}

const FIELDS: Record<Kind, string[]> = { pages: ["title", "nav", "description", "place"], updates: ["title", "date", "kind", "order"] };
const FIXED = ["index", "changelog", "commands", "troubleshooting"]; // linked from every page
const MAX_TEXT = 400_000, MAX_PICTURE = 1_500_000;

type Status = "live" | "draft";
interface Row { kind: Kind; name: string; status: Status; ext: Ext; text: string }
export interface Edit { kind: Kind; name: string; meta: Record<string, string>; body: string; rev?: string }

const today = () => new Date().toISOString().slice(0, 10);
const own = <T>(o: Record<string, T>, k: string): T | undefined => (Object.hasOwn(o, k) ? o[k] : undefined);

async function sha(text: string): Promise<string> {
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function valid(kind: unknown, name: unknown): asserts kind is Kind {
  if ((kind !== "pages" && kind !== "updates") || typeof name !== "string" || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(name)) throw new DocError("That page name is not valid.");
}

export class Store {
  constructor(private env: Env, private by = "system") {}
  private q(sql: string, ...values: unknown[]) {
    return this.env.DB.prepare(sql).bind(...values);
  }

  // ---- Reading ----

  private async rows(): Promise<{ docs: Row[]; nav: Group[]; uploaded: Pictures }> {
    const [docs, nav, pics] = await this.env.DB.batch<any>([
      this.q("SELECT kind, name, status, ext, text FROM docs"),
      this.q("SELECT value FROM settings WHERE key = 'nav'"),
      this.q("SELECT name, theme, file, w, h FROM pictures"),
    ]);
    const uploaded: Pictures = {};
    for (const { name, theme, file, w, h } of pics!.results) (uploaded[name] ??= {})[theme as "light" | "dark"] = { file, w, h };
    return { docs: docs!.results as Row[], nav: JSON.parse(nav!.results[0]?.value ?? "[]"), uploaded };
  }

  private async source(): Promise<{ src: Source; docs: Row[] }> {
    const { docs, nav, uploaded } = await this.rows();
    const src: Source = { nav, pages: {}, updates: {}, pictures: { ...(content.pictures as Pictures), ...uploaded }, versions: content.versions };
    for (const d of docs) if (d.status === "live") src[d.kind][d.name] = parse(d.text, d.ext);
    return { src, docs };
  }

  private async one(kind: Kind, name: string): Promise<Partial<Record<Status, Row>>> {
    const { results } = await this.q("SELECT * FROM docs WHERE kind = ? AND name = ?", kind, name).all<Row>();
    return Object.fromEntries(results.map((r) => [r.status, r]));
  }

  private item(kind: Kind, name: string, docs: Row[]) {
    const mine = docs.filter((d) => d.kind === kind && d.name === name), draft = mine.find((d) => d.status === "draft");
    const d = parse((draft ?? mine[0]!).text);
    return { kind, name, title: (kind === "pages" ? navName(d) : d.meta.title) || name, draft: !!draft, live: mine.some((x) => x.status === "live"), date: d.meta.date ?? "", tag: d.meta.kind ?? "", order: Number(d.meta.order ?? 0) };
  }

  async state() {
    const { src, docs } = await this.source();
    const names = (kind: Kind) => [...new Set(docs.filter((d) => d.kind === kind).map((d) => d.name))].sort(), menu = order(src);
    return {
      groups: src.nav.map((g) => ({ name: g.group, pages: g.pages.map((p) => this.item("pages", p, docs)) })),
      new: names("pages").filter((p) => !menu.includes(p)).map((p) => this.item("pages", p, docs)),
      updates: names("updates").map((u) => this.item("updates", u, docs)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.order - a.order)),
      pictures: Object.fromEntries(Object.entries(src.pictures).filter(([n]) => !n.startsWith("card-")).sort(([a], [b]) => (a < b ? -1 : 1)).map(([n, p]) => [n, { light: p.light?.file, dark: p.dark?.file }])),
      kinds: KINDS,
      today: today(),
    };
  }

  async get(kind: unknown, name: string) {
    valid(kind, name);
    const { live, draft } = await this.one(kind, name), row = draft ?? live;
    if (!row) throw new DocError("That page no longer exists.");
    const d = parse(row.text, row.ext);
    const { results: history } = await this.q("SELECT id, at, by FROM history WHERE kind = ? AND name = ? ORDER BY id DESC LIMIT 50", kind, name).all();
    return { ...this.item(kind, name, [live, draft].filter((x) => !!x)), meta: d.meta, body: d.body.replace(/^\n+|\n+$/g, ""), ext: d.ext, rev: await sha(row.text), history, fixed: kind === "pages" && FIXED.includes(name) };
  }

  async earlier(kind: unknown, name: string, id: string) {
    valid(kind, name);
    const row = await this.q("SELECT text FROM history WHERE kind = ? AND name = ? AND id = ?", kind, name, Number(id)).first<{ text: string }>();
    if (!row) throw new DocError("That version does not exist.");
    const d = parse(row.text);
    return { meta: d.meta, body: d.body.replace(/^\n+|\n+$/g, "") };
  }

  // ---- Writing ----

  private fromEdit(e: Edit, ext: Ext): Doc {
    const meta = Object.fromEntries(FIELDS[e.kind].map((k) => [k, String(e.meta?.[k] ?? "")]));
    const d: Doc = { meta, body: String(e.body ?? ""), ext };
    if (d.body.length > MAX_TEXT) throw new DocError("This text is too long for one page. Split it into two.");
    return d;
  }
  private put(kind: Kind, name: string, status: Status, d: Doc) {
    return this.q("INSERT INTO docs (kind, name, status, ext, text) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET ext = excluded.ext, text = excluded.text", kind, name, status, d.ext, dump(d));
  }
  private drop(kind: Kind, name: string, status: Status) {
    return this.q("DELETE FROM docs WHERE kind = ? AND name = ? AND status = ?", kind, name, status);
  }
  private keep(r: Row) {
    return this.q("INSERT INTO history (kind, name, ext, text, at, by) VALUES (?, ?, ?, ?, ?, ?)", r.kind, r.name, r.ext, r.text, new Date().toISOString(), this.by);
  }
  private set(key: string, value: string) {
    return this.q("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT DO UPDATE SET value = excluded.value", key, value);
  }
  private pages(out: Built) {
    return [
      this.q("DELETE FROM rendered"),
      ...Object.entries({ ...out.pages, "search.js": out.search, "latest.json": out.latest }).map(([name, body]) => this.q("INSERT INTO rendered (name, body) VALUES (?, ?)", name, body)),
    ];
  }

  async create(kind: unknown, title: string) {
    const base = slug(title).slice(0, 60).replace(/-+$/, "");
    valid(kind, base);
    const { src, docs } = await this.source(), taken = new Set(docs.filter((d) => d.kind === kind).map((d) => d.name));
    let name = base;
    for (let n = 2; taken.has(name); n++) name = `${base}-${n}`;
    const meta: Record<string, string> = { title: title.trim() };
    if (kind === "updates") Object.assign(meta, { date: today(), kind: KINDS[0], order: String(Math.floor(Date.now() / 1000)) });
    else {
      const g = src.nav.find((x) => x.group === "Tutorials") ?? src.nav.at(-1)!;
      meta.place = `${g.group}|${g.pages.at(-1) ?? ""}`;
    }
    await this.put(kind, name, "draft", { meta, body: "", ext: "md" }).run();
    return { name };
  }

  async save(e: Edit) {
    valid(e.kind, e.name);
    const { live, draft } = await this.one(e.kind, e.name), row = draft ?? live;
    if (!row) throw new DocError("That page no longer exists.");
    if (e.rev !== (await sha(row.text))) throw new Conflict("This text was changed in another window. Copy what you need, then reload the page.");
    const d = this.fromEdit(e, row.ext);
    if (!d.meta.title!.trim()) throw new DocError("Add a title.");
    await this.put(e.kind, e.name, "draft", d).run();
    return { rev: await sha(dump(d)) };
  }

  /** The site as it would be with this text published. */
  private withDoc(src: Source, kind: Kind, name: string, d: Doc): Doc {
    const { place = "", ...meta } = d.meta;
    d = { ...d, meta };
    if (kind === "updates") {
      if (!KINDS.includes(meta.kind ?? "")) throw new DocError("Choose New, Improved or Fixed.");
    } else if (place || !order(src).includes(name)) {
      if (name === "index") throw new DocError("The home page always comes first.");
      const [group = "", after = ""] = place.split("|");
      if (!group.trim()) throw new DocError("Choose where the page goes in the menu.");
      const nav = src.nav.map((g) => ({ group: g.group, pages: g.pages.filter((p) => p !== name) }));
      let g = nav.find((x) => x.group === group);
      if (!g) nav.push((g = { group: group.trim(), pages: [] }));
      g.pages.splice(g.pages.indexOf(after) + 1, 0, name);
      src.nav = nav.filter((x) => x.pages.length);
      if (order(src)[0] !== "index") throw new DocError("The home page always comes first. Place this page after it.");
    }
    src[kind][name] = d;
    return d;
  }

  async publish(kind: unknown, name: string) {
    valid(kind, name);
    const { src, docs } = await this.source();
    const mine = (s: Status) => docs.find((d) => d.kind === kind && d.name === name && d.status === s), draft = mine("draft"), live = mine("live");
    if (!draft) throw new DocError("There is nothing new to publish.");
    const parsed = parse(draft.text, draft.ext);
    if (!parsed.body.trim()) throw new DocError("There is no text yet.");
    const d = this.withDoc(src, kind, name, parsed), out = await build(src);
    await this.env.DB.batch([...(live ? [this.keep(live)] : []), this.put(kind, name, "live", d), this.drop(kind, name, "draft"), this.set("nav", JSON.stringify(src.nav)), ...this.pages(out)]);
    return { url: kind === "pages" ? `/docs/${name === "index" ? "" : name}` : `/docs/changelog#${name}` };
  }

  async discard(kind: unknown, name: string) {
    valid(kind, name);
    const { live, draft } = await this.one(kind, name);
    // Changes to a published page can be brought back; a draft nobody saw is gone.
    if (draft) await this.env.DB.batch([...(live ? [this.keep(draft)] : []), this.drop(kind, name, "draft")]);
    return { live: !!live };
  }

  async offline(kind: unknown, name: string) {
    valid(kind, name);
    if (kind === "pages" && FIXED.includes(name)) throw new DocError("Every page links to this one, so it has to stay.");
    const { src, docs } = await this.source();
    const live = docs.find((d) => d.kind === kind && d.name === name && d.status === "live"), draft = docs.find((d) => d.kind === kind && d.name === name && d.status === "draft");
    if (!live) throw new DocError("It is not published.");
    const d = parse((draft ?? live).text, (draft ?? live).ext);
    delete src[kind][name];
    if (kind === "pages") {
      const g = src.nav.find((x) => x.pages.includes(name))!;
      d.meta.place ||= `${g.group}|${g.pages[g.pages.indexOf(name) - 1] ?? ""}`;
      src.nav = src.nav.map((x) => ({ ...x, pages: x.pages.filter((p) => p !== name) })).filter((x) => x.pages.length);
    }
    const out = await build(src);
    await this.env.DB.batch([this.keep(live), this.drop(kind, name, "live"), this.put(kind, name, "draft", d), this.set("nav", JSON.stringify(src.nav)), ...this.pages(out)]);
    return {};
  }

  /** The article alone, for the pane beside the text, and anything that would stop it publishing. */
  async preview(e: Edit) {
    valid(e.kind, e.name);
    const { src, docs } = await this.source(), ext = docs.find((d) => d.kind === e.kind && d.name === e.name)?.ext ?? "md", d = this.fromEdit(e, ext);
    let html: string, problem = "";
    if (e.kind === "updates") html = render({ meta: {}, body: updateHtml(e.name, d), ext: "html" }, src).body;
    else {
      const group = d.meta.place?.split("|")[0] || src.nav.find((g) => g.pages.includes(e.name))?.group || "";
      html = (e.name === "index" ? "" : header(d, group)) + render(d, src).body;
    }
    try {
      this.withDoc(src, e.kind, e.name, d);
      await build(src);
    } catch (x) {
      if (!(x instanceof DocError)) throw x;
      problem = x.message;
    }
    return { html: html.replaceAll('src="assets/', 'src="/docs/assets/'), problem };
  }

  /** The whole page as readers would see it, from the draft. */
  async full(kind: unknown, name: string): Promise<string> {
    valid(kind, name);
    const { src, docs } = await this.source(), mine = docs.filter((d) => d.kind === kind && d.name === name), row = mine.find((d) => d.status === "draft") ?? mine[0];
    if (!row) throw new DocError("That page no longer exists.");
    this.withDoc(src, kind, name, parse(row.text, row.ext));
    return (await build(src)).pages[kind === "pages" ? name : "changelog"]!;
  }

  // ---- Pictures ----

  async picture(title: string, files: { light?: string; dark?: string }) {
    const base = slug(title).slice(0, 50).replace(/-+$/, "");
    if (!base) throw new DocError("Give the picture a short name, such as drive-search.");
    const { src } = await this.source();
    let name = base;
    for (let n = 2; own(src.pictures, name); n++) name = `${base}-${n}`;
    const rows: D1PreparedStatement[] = [];
    for (const theme of ["light", "dark"] as const) {
      const sent = files?.[theme];
      if (!sent) continue;
      let data: Uint8Array;
      try {
        data = Uint8Array.from(atob(sent), (c) => c.charCodeAt(0));
      } catch {
        throw new DocError("The picture did not arrive in one piece. Try again.");
      }
      const info = imageInfo(data);
      if (!info) throw new DocError("That file is not a picture these docs can use.");
      if (data.length > MAX_PICTURE) throw new DocError("That picture is too large. Save it smaller than 1.5 MB.");
      rows.push(this.q("INSERT INTO pictures (name, theme, file, w, h, data, by) VALUES (?, ?, ?, ?, ?, ?, ?)", name, theme, `${name}-${theme}.${info.ext}`, info.w, info.h, data, this.by));
    }
    if (!rows.length) throw new DocError("Choose a picture.");
    await this.env.DB.batch(rows);
    return { name };
  }

  async pictureFile(file: string): Promise<Uint8Array | null> {
    const row = await this.q("SELECT data FROM pictures WHERE file = ?", file).first<{ data: ArrayBuffer | number[] }>();
    return row && new Uint8Array(row.data);
  }

  // ---- Serving ----

  async page(name: string): Promise<string | null> {
    const get = () => this.env.DB.batch<{ value?: string; body?: string }>([this.q("SELECT value FROM settings WHERE key = 'release'"), this.q("SELECT body FROM rendered WHERE name = ?", name)]);
    let [release, page] = await get();
    if (release!.results[0]?.value !== content.release) {
      await this.sync();
      [release, page] = await get();
    }
    return page!.results[0]?.body ?? null;
  }

  /**
   * Brings in the text that came with this version of the site. New texts are
   * added. A text that was changed online is never replaced, and one that was
   * taken off the site does not come back.
   */
  async sync(): Promise<void> {
    const { src, docs } = await this.source();
    const seeds = new Map((await this.q("SELECT kind, name, hash FROM seeds").all<{ kind: string; name: string; hash: string }>()).results.map((s) => [`${s.kind}/${s.name}`, s.hash]));
    const todo: D1PreparedStatement[] = [];
    if (!src.nav.length) src.nav = structuredClone(content.nav);
    for (const c of content.docs as (Omit<Row, "status"> & { hash: string })[]) {
      const before = seeds.get(`${c.kind}/${c.name}`), live = docs.find((d) => d.kind === c.kind && d.name === c.name && d.status === "live");
      if (before === c.hash) continue;
      todo.push(this.q("INSERT INTO seeds (kind, name, hash) VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET hash = excluded.hash", c.kind, c.name, c.hash));
      if (before ? !live || (await sha(live.text)) !== before : live) continue;
      if (live) todo.push(this.keep(live));
      const d = (src[c.kind][c.name] = parse(c.text, c.ext));
      todo.push(this.put(c.kind, c.name, "live", d));
      if (c.kind === "pages" && !order(src).includes(c.name)) {
        const home = content.nav.find((g) => g.pages.includes(c.name));
        let g = src.nav.find((x) => x.group === home?.group);
        if (!g) src.nav.push((g = { group: home?.group ?? "More", pages: [] }));
        g.pages.splice(g.pages.indexOf(home?.pages[home.pages.indexOf(c.name) - 1] ?? "") + 1, 0, c.name);
      }
    }
    const out = await build(src);
    await this.env.DB.batch([...todo, this.set("nav", JSON.stringify(src.nav)), this.set("release", content.release), ...this.pages(out)]);
  }
}
