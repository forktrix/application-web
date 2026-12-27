/**
 * Builds every docs page from its text. Nothing is stored here: build()
 * returns the finished pages, or throws a DocError that says what to fix.
 *
 * A page is a few "key: value" lines, an empty line, then Markdown (md.ts) or,
 * for the docs home, HTML. Shortcodes:
 *
 *     {{shot name | description | caption}}   a picture, light and dark
 *     {{diagram name | caption}}              a drawing from diagrams.ts
 *     {{updates}}  {{latest 3}}               every update, or the newest few
 */
import { DIAGRAMS } from "./diagrams.ts";
import { attr, DocError, plain, slug, toHtml, unescape } from "./md.ts";
import { TEMPLATE } from "./template.ts";

export type Kind = "pages" | "updates";
export type Ext = "md" | "html";
export interface Doc { meta: Record<string, string>; body: string; ext: Ext }
export interface Group { group: string; pages: string[] }
export interface Picture { file: string; w: number; h: number }
export type Pictures = Record<string, { light?: Picture; dark?: Picture }>;
export interface Source {
  nav: Group[];
  pages: Record<string, Doc>;
  updates: Record<string, Doc>;
  pictures: Pictures;
  /** A short hash for each stylesheet and script, so browsers never mix old and new. */
  versions: Record<string, string>;
}

export const KINDS = ["New", "Improved", "Fixed"];
export const order = (src: Source) => src.nav.flatMap((g) => g.pages);
export const navName = (d: Doc) => d.meta.nav || d.meta.title || "";

export function parse(text: string, ext: Ext = "md"): Doc {
  text = text.replaceAll("\r\n", "\n");
  const cut = text.indexOf("\n\n"), head = cut < 0 ? text : text.slice(0, cut);
  const meta: Record<string, string> = {};
  for (const l of head.split("\n")) {
    const at = l.indexOf(":"), v = l.slice(at + 1).trim();
    if (at > 0 && v) meta[l.slice(0, at)] = v;
  }
  return { meta, body: cut < 0 ? "" : text.slice(cut + 2), ext };
}

export function dump(d: Doc): string {
  const lines = Object.entries(d.meta).map(([k, v]) => [k, String(v).replace(/\s+/g, " ").trim()]).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}\n`);
  return `${lines.join("")}\n${d.body.replace(/^\n+|\n+$/g, "")}\n`;
}

// ---- Pictures, drawings and commands ----

function picture(src: Source, name: string, alt: string, eager = false): string {
  const found = Object.entries(src.pictures[name] ?? {}) as [string, Picture][];
  if (!found.length) throw new DocError(`The picture “${name}” does not exist. Upload it with the Picture button, or choose another.`);
  const only = found.length === 1 ? " always" : ""; // one capture, shown in both themes
  return found.map(([theme, p]) =>
    `<img class="only-${theme}${only}" src="assets/img/${p.file}" width="${p.w}" height="${p.h}" alt="${attr(alt)}"${eager ? "" : ' loading="lazy"'} decoding="async">`).join("");
}

function parts(all: string, inner: string, n: number, what: string): string[] {
  const p = inner.split("|").map((x) => x.trim());
  if (p.length !== n) throw new DocError(`“${all.slice(0, 60)}” is not complete. Write it as ${what}.`);
  return p;
}

// ---- Updates ----

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** 2026-12-27 or, when the day is not known, 2026-12. */
export function when(value = ""): string {
  const m = /^(\d{4})-(\d\d)(?:-(\d\d))?$/.exec(value);
  const d = m && new Date(Date.UTC(+m[1]!, +m[2]! - 1, +(m[3] ?? 1)));
  if (!m || !d || d.getUTCMonth() !== +m[2]! - 1) throw new DocError(`“${value}” is not a date. Write it as year-month-day, such as 2026-12-27.`);
  return `${m[3] ? `${+m[3]} ` : ""}${MONTHS[+m[2]! - 1]} ${m[1]}`;
}

export function newest(updates: Record<string, Doc>): [string, Doc][] {
  for (const [name, d] of Object.entries(updates)) for (const key of ["title", "date"]) if (!d.meta[key]) throw new DocError(`The update “${d.meta.title ?? name}” needs a ${key}.`);
  return Object.entries(updates).sort(([, a], [, b]) => (a.meta.date! < b.meta.date! ? 1 : a.meta.date! > b.meta.date! ? -1 : Number(b.meta.order ?? 0) - Number(a.meta.order ?? 0)));
}

export function updateHtml(name: string, d: Doc): string {
  const body = toHtml(d.body).replace(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/g, (_, t) => `<h3 data-notoc id="${name}-${slug(t)}">${t}</h3>`);
  const kind = d.meta.kind ?? KINDS[0]!;
  return `<div class="log"><div class="when">${when(d.meta.date)}<span class="kind ${slug(kind)}">${attr(kind)}</span></div><div><h2 id="${name}">${plain(d.meta.title ?? "")}</h2>${body}</div></div>`;
}

const latest = (src: Source, n: number) =>
  `<ul class="latest">${newest(src.updates).slice(0, n).map(([name, d]) => `<li><a href="changelog.html#${name}"><time>${when(d.meta.date)}</time><b>${plain(d.meta.title!)}</b></a></li>`).join("")}</ul>`;

// ---- Pages ----

type Toc = [level: number, id: string, text: string][];
const text = (t: string) => unescape(t.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

export function render(d: Doc, src: Source): { body: string; toc: Toc } {
  let body = d.ext === "md" ? toHtml(d.body) : d.body;
  body = body.replaceAll("{{updates}}", () => newest(src.updates).map(([n, u]) => updateHtml(n, u)).join("\n"));
  body = body.replace(/\{\{latest (\d+)\}\}/g, (_, n) => latest(src, +n));
  body = body.replace(/\{\{shot ([\s\S]+?)\}\}/g, (all, inner) => {
    const [name, alt, cap] = parts(all, inner, 3, "{{shot name | description | caption}}") as [string, string, string];
    return `<figure class="shot"><button type="button" class="zoom" aria-label="Enlarge: ${attr(alt)}">${picture(src, name, alt)}</button>${cap ? `<figcaption>${cap}</figcaption>` : ""}</figure>`;
  });
  body = body.replace(/\{\{card (.+?)\}\}/g, (_, name) => picture(src, name, ""));
  body = body.replace(/\{\{hero (.+?) \| (.+?)\}\}/g, (_, name, alt) => picture(src, name, alt, true));
  body = body.replace(/\{\{diagram ([\s\S]+?)\}\}/g, (all, inner) => {
    const [name, cap] = parts(all, inner, 2, "{{diagram name | caption}}") as [string, string];
    if (!Object.hasOwn(DIAGRAMS, name)) throw new DocError(`There is no drawing called “${name}”. The drawings are: ${Object.keys(DIAGRAMS).join(", ")}.`);
    return `<figure class="diagram"><div class="diagram-box">${DIAGRAMS[name]}</div><figcaption>${cap}</figcaption></figure>`;
  });
  body = body.replace(/<pre data-on="(.*?)">([\s\S]*?)<\/pre>/g, (_, where, code) =>
    `<div class="code"><div class="code-head"><span>${where}</span><button type="button" class="copy">Copy</button></div><pre tabindex="0"><code>${code.replace(/^\n+|\n+$/g, "")}</code></pre></div>`);
  const left = /\{\{[\s\S]*?\}\}/.exec(body);
  if (left) throw new DocError(`“${left[0].slice(0, 60)}” is not something these docs know. To show it as text, put it between \` marks.`);

  const toc: Toc = [];
  body = body.replace(/<h([23])\b([^>]*)>([\s\S]*?)<\/h\1>/g, (_, level, attrs: string, t: string) => {
    const id = /id="(.*?)"/.exec(attrs)?.[1] ?? slug(t);
    // Steps and cards get no "#" link (a card is itself a link).
    if (attrs.includes("data-notoc")) return `<h${level} id="${id}">${t}</h${level}>`;
    toc.push([+level, id, text(t)]);
    return `<h${level} id="${id}">${t}<a class="anchor" href="#${id}" aria-label="Link to this section">#</a></h${level}>`;
  });
  return { body, toc };
}

export const header = (d: Doc, group: string) =>
  `<p class="crumb">${plain(group)}</p><h1>${plain(d.meta.title ?? "")}</h1><p class="lede">${plain(d.meta.description ?? "")}</p>`;

export interface Entry { p: string; h: string; t: string; c: string }

/** Search entries: the page, each heading, each troubleshooting item. */
function sections(name: string, d: Doc, body: string, toc: Toc): Entry[] {
  const out: Entry[] = [{ p: name, h: "", t: d.meta.title!, c: d.meta.description! }];
  const names = new Map(toc.map(([, id, t]) => [id, t]));
  const chunks = body.replace(/<div class="when">[\s\S]*?<\/div>/g, "").split(/<h[23] id="(.*?)">/);
  const cut = (s: string) => [...s].slice(0, 600).join("");
  for (let i = 1; i < chunks.length; i += 2) {
    const id = chunks[i]!, chunk = chunks[i + 1]!;
    const rest = chunk.replace(/^.*?<\/h[23]>/s, "").replace(/<details[\s\S]*?<\/details>|<svg[\s\S]*?<\/svg>/g, "");
    out.push({ p: name, h: id, t: names.get(id) || text(chunk.split("</h", 1)[0]!), c: cut(text(rest)) });
  }
  for (const m of body.matchAll(/<details class="issue" id="(.*?)">\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)) out.push({ p: name, h: m[1]!, t: text(m[2]!), c: cut(text(m[3]!)) });
  return out;
}

const ids = (page: string) => [...page.replace(/<svg[\s\S]*?<\/svg>/g, "").matchAll(/\bid="(.*?)"/g)].map((m) => m[1]!); // drawings have their own

/** Every internal link must work, and no two places may share an address. */
function* check(name: string, out: Record<string, string>, known: Record<string, Set<string>>, src: Source) {
  const page = out[name]!, title = navName(src.pages[name]!), seen = ids(page);
  for (const id of new Set(seen.filter((x, i) => seen.indexOf(x) !== i))) yield `${title}: two headings have the same address, “#${id}”. Change one title, or end it with {#another-name}.`;
  for (const href of new Set([...page.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]!))) {
    if (/^(https?:|mailto:|data:|\/|assets\/|search\.js)/.test(href)) continue;
    const [file = "", hash = ""] = unescape(href).split("#");
    const target = file ? file.replace(/\.html$/, "") : name;
    if (!known[target]) yield `${title}: the link “${href}” leads to a page that does not exist or is not published yet.`;
    else if (hash && !known[target].has(hash)) yield `${title}: the link “${href}” leads to a heading that does not exist.`;
  }
}

/** Writers link to "drive.html"; readers get /docs/drive. */
export const address = (html: string) =>
  html.replace(/\b(href|src)="(?:([a-z0-9-]+)\.html(#[^"]*)?|(assets\/[^"]*|search\.js[^"]*))"/g, (_, a, page, hash = "", file) => `${a}="/docs/${file ?? (page === "index" ? "" : page) + hash}"`);

async function hash(data: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(data));
  return [...new Uint8Array(d).slice(0, 4)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export interface Built { pages: Record<string, string>; search: string; latest: string }

export async function build(src: Source): Promise<Built> {
  const all = order(src), index: Entry[] = [], out: Record<string, string> = {};
  for (const name of all) {
    if (!src.pages[name]) throw new DocError(`The menu lists “${name}”, but that page does not exist.`);
    for (const key of ["title", "description"]) if (!src.pages[name].meta[key]) throw new DocError(`The page “${src.pages[name].meta.title ?? name}” needs a ${key}.`);
  }
  const rendered = all.map((name) => {
    const d = src.pages[name]!;
    try {
      const r = render(d, src);
      index.push(...sections(name, d, r.body, r.toc));
      return r;
    } catch (e) {
      throw e instanceof DocError ? new DocError(`${navName(d)}: ${e.message}`) : e;
    }
  });
  const search = `window.SEARCH_INDEX=${JSON.stringify(index)};\n`;
  const versions: Record<string, string> = { ...src.versions, "search.js": await hash(search) };

  all.forEach((name, i) => {
    const d = src.pages[name]!, { body, toc } = rendered[i]!, home = name === "index", label = (p: string) => plain(navName(src.pages[p]!));
    const fill: Record<string, string> = {
      TITLE: home ? "Forktrix Cloud Docs" : `${plain(d.meta.title!)} · Forktrix Cloud Docs`,
      DESC: attr(d.meta.description!),
      CLASS: home ? "home" : "doc",
      NAV: src.nav.filter((g) => g.pages.length).map((g) => `<section><h2>${plain(g.group)}</h2><ul>${g.pages.map((p) => `<li><a href="${p}.html"${p === name ? ' aria-current="page"' : ""}>${label(p)}</a></li>`).join("")}</ul></section>`).join(""),
      HEADER: home ? "" : header(d, src.nav.find((g) => g.pages.includes(name))!.group),
      BODY: body,
      PREVNEXT:
        (i ? `<a class="prev" href="${all[i - 1]}.html"><span>Previous</span>${label(all[i - 1]!)}</a>` : "") +
        (i < all.length - 1 ? `<a class="next" href="${all[i + 1]}.html"><span>Next</span>${label(all[i + 1]!)}</a>` : ""),
      TOC: home || toc.length < 2 ? "" : `<nav class="toc" aria-label="On this page"><h2>On this page</h2><ul>${toc.map(([l, h, t]) => `<li class="l${l}"><a href="#${h}">${attr(t)}</a></li>`).join("")}</ul></nav>`,
    };
    out[name] = TEMPLATE.replace(/\{\{([A-Z]+)\}\}/g, (_, k) => fill[k]!);
  });

  const known = Object.fromEntries(all.map((name) => [name, new Set(ids(out[name]!))]));
  const problems = all.flatMap((name) => [...check(name, out, known, src)]);
  if (problems.length) throw new DocError(problems.slice(0, 4).join(" "));
  for (const name of all) out[name] = address(out[name]!.replace(/"(assets\/[\w.]+\.(?:css|js)|search\.js)"/g, (_, f) => `"${f}?v=${versions[f] ?? ""}"`));
  // For the front page of the site.
  const recent = newest(src.updates).slice(0, 4).map(([name, d]) => ({ title: d.meta.title, date: when(d.meta.date), url: `/docs/changelog#${name}` }));
  return { pages: out, search, latest: JSON.stringify(recent) };
}
