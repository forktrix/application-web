/**
 * Turns the Markdown used in the docs into HTML.
 *
 * Ordinary Markdown, plus a few blocks these docs need:
 *
 *     ```On the PC                 a command box with a title and a Copy button
 *     :::note  :::warning  :::danger      coloured notes, closed by :::
 *     :::steps                     numbered steps, one "### Title" for each
 *     :::issue Title {#id}         a problem that opens to show the answer
 *     :::commands                  a table laid out for long commands
 *     [[Build → Drive]]            a place in the dashboard
 *     ![Description](picture-name "Caption")      a picture from the library
 */

/** A mistake in the text, explained so that the writer can fix it. */
export class DocError extends Error {}

const INLINE_TAGS = "a|b|strong|i|em|code|span|kbd|br|sub|sup|small|mark";
const BLOCK_TAGS = "div|section|table|figure|details|ul|ol|p|pre|h2|h3|svg|dl";
const NOTES: Record<string, string> = { note: "", warning: " warn", danger: " stop" };
const ITEM = /^([-*]|\d{1,3}[.)]) +(\S.*)/;
const STARTS = new RegExp(`^(?:#{1,4} |\`\`\`|:::|> |[-*] +\\S|1[.)] +\\S|\\{\\{|</?(?:${BLOCK_TAGS})\\b|!\\[)`);
const BLOCK = new RegExp(`^</?(?:${BLOCK_TAGS})\\b`);
const RULE = /^\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?$/;

export const slug = (t: string) => t.replace(/<[^>]+>|&#?\w+;/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };
export const unescape = (t: string) =>
  t.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) => {
    const n = hex ? parseInt(hex, 16) : dec ? parseInt(dec, 10) : 0;
    return n ? (n <= 0x10ffff ? String.fromCodePoint(n) : all) : (NAMED[name] ?? all);
  });

/** For text between tags. */
export const plain = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** For text inside an attribute. */
export const attr = (t: string) => plain(unescape(t)).replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
// "{{" is written as entities, so text such as n8n's {{ $json }} is left alone.
const literal = (t: string) => plain(t).replaceAll("{{", "&#123;&#123;").replaceAll("}}", "&#125;&#125;");

function inline(t: string): string {
  const kept: string[] = [];
  const keep = (s: string) => `\0${kept.push(s) - 1}\0`;

  t = t.replace(new RegExp(`\\\\([\\\\\`*\\[\\]{}<>|#!])|(\`+)([\\s\\S]+?)\\2(?!\`)|</?(?:${INLINE_TAGS})(?:\\s[^<>]*)?/?>`, "g"), (all, escaped, tick, code) => {
    if (escaped) return keep(literal(escaped));
    if (!tick) return keep(all);
    if (code.length > 2 && code.startsWith(" ") && code.endsWith(" ") && code.trim()) code = code.slice(1, -1);
    return keep(`<code>${literal(code)}</code>`);
  });
  t = t.replace(/&(?!#?\w+;)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  if (/!\[[^\]]*\]\(/.test(t)) throw new DocError("Put the picture on a line of its own, with an empty line before and after it.");

  t = t.replace(/\[\[(.+?)\]\]/g, (_, place) => keep('<span class="path">') + place + keep("</span>"));
  t = t.replace(/\[([^\[\]]+)\]\(([^()\s]+)\)/g, (_, words, url) => {
    if (/^(?!https?:|mailto:)[a-z][a-z0-9+.-]*:/i.test(url)) throw new DocError(`The link “${url}” is not allowed. Links start with https:// or name a page, such as drive.html.`);
    return keep(`<a href="${attr(url)}">`) + words + keep("</a>");
  });
  t = t.replace(/\*\*(?=\S)([\s\S]+?)(?<=\S)\*\*/g, "<strong>$1</strong>").replace(/\*(?=\S)([\s\S]+?)(?<=\S)\*/g, "<em>$1</em>");
  while (t.includes("\0")) t = t.replace(/\0(\d+)\0/g, (_, i) => kept[+i]!);
  return t;
}

function picture(alt: string, name: string, caption: string): string {
  alt = alt.trim();
  if (!/^[a-z0-9-]+$/.test(name)) throw new DocError(`The picture “${name}” is not in the picture library. Upload it with the Picture button.`);
  if (!alt) throw new DocError(`The picture “${name}” needs a description between the square brackets, for people who cannot see it.`);
  const safe = (s: string) => s.replaceAll("|", "&#124;").replaceAll("}}", "&#125;&#125;");
  return `{{shot ${name} | ${safe(alt)} | ${safe(inline(caption.trim()))}}}`;
}

function cells(line: string): string[] {
  line = line.trim().replace(/^\s*\||(?<!\\)\|\s*$/g, "");
  const out: string[] = [];
  let cur = "", tick = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i]!;
    if (c === "\\" && line[i + 1] === "|") {
      cur += tick ? "|" : "\\|";
      i++;
      continue;
    }
    if (c === "`") tick = !tick;
    if (c === "|") {
      out.push(cur);
      cur = "";
      tick = false;
    } else cur += c;
  }
  return [...out, cur].map((x) => inline(x.trim()));
}

/** Lines of a ::: block starting at i, and where it ends. */
function container(lines: string[], i: number): [string[], number] {
  let depth = 1, fence = false;
  for (let j = i + 1; j < lines.length; j++) {
    const s = lines[j]!.trim();
    if (s.startsWith("```")) fence = !fence;
    else if (!fence && /^:::\w/.test(s)) depth++;
    else if (!fence && s === ":::" && !--depth) return [lines.slice(i + 1, j), j + 1];
  }
  throw new DocError(`The block “${lines[i]!.trim()}” is not closed. Add a line with only ::: after it.`);
}

function headingId(t: string): [string, string] {
  const m = /^(.*?)\s*\{#([a-z0-9-]+)\}$/.exec(t);
  return m ? [m[1]!, m[2]!] : [t, ""];
}

function special(head: string, inner: string[]): string {
  const [, kind = "", rest = ""] = /^:::(\S*) ?(.*)$/.exec(head.trim())!;
  if (kind in NOTES) return `<div class="note${NOTES[kind]}">${blocks(inner)}</div>`;
  if (kind === "commands") return blocks(inner).replaceAll("<table>", '<table class="cmds">');
  if (kind === "issue") {
    const [title, id] = headingId(rest.trim());
    if (!title) throw new DocError("A question needs a title on the same line, such as “:::issue The page does not open”.");
    return `<details class="issue" id="${id || slug(title)}"><summary>${inline(title)}</summary><div>${blocks(inner)}</div></details>`;
  }
  if (kind === "steps") {
    const steps: [string, string[]][] = [];
    let fence = false, depth = 0;
    for (const l of inner) {
      const s = l.trim();
      if (!fence && !depth && l.startsWith("### ")) {
        steps.push([l.slice(4).trim(), []]);
        continue;
      }
      if (s.startsWith("```")) fence = !fence;
      else if (!fence && s.startsWith(":::")) depth += s === ":::" ? -1 : 1;
      if (steps.length) steps.at(-1)![1].push(l);
      else if (s) throw new DocError("Inside :::steps, begin every step with a line such as “### Open the page”.");
    }
    return `<ol class="steps">${steps.map(([t, b]) => `<li><h3 data-notoc>${inline(t)}</h3>${blocks(b)}</li>`).join("")}</ol>`;
  }
  throw new DocError(`“:::${kind}” is not a block these docs know. Use note, warning, danger, steps, issue or commands.`);
}

function listing(lines: string[], i: number): [string, number] {
  const ordered = /^\d/.test(lines[i]!);
  const start = ordered ? parseInt(lines[i]!, 10) : 1;
  const items: string[] = [];
  const nextText = (k: number) => {
    while (k < lines.length && !lines[k]!.trim()) k++;
    return k;
  };
  while (i < lines.length) {
    const m = ITEM.exec(lines[i]!);
    if (!m || /^\d/.test(m[1]!) !== ordered) break;
    const item = [m[2]!];
    for (i++; i < lines.length; i++) {
      const l = lines[i]!;
      if (l.startsWith("  ")) item.push(l);
      else if (!l.trim()) {
        const k = nextText(i);
        if (k < lines.length && lines[k]!.startsWith("  ")) item.push("");
        else break;
      } else if (STARTS.test(l) || ITEM.test(l)) break;
      else item.push(l);
    }
    const indents = item.slice(1).filter((l) => l.startsWith("  ")).map((l) => l.length - l.trimStart().length);
    const pad = indents.length ? Math.min(...indents) : 0;
    const body = [item[0]!, ...item.slice(1).map((l) => (l.startsWith("  ") ? l.slice(pad) : l))];
    let h = blocks(body);
    if (!body.includes("")) h = h.replace(/^<p>([\s\S]*?)<\/p>/, (_, t) => t); // a short item: no paragraph around its text
    items.push(`<li>${h}</li>`);
    const k = nextText(i);
    if (k < lines.length && ITEM.test(lines[k]!)) i = k;
  }
  const tag = ordered ? "ol" : "ul";
  return [`<${tag}${start !== 1 ? ` start="${start}"` : ""}>${items.join("")}</${tag}>`, i];
}

function blocks(lines: string[]): string {
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i]!, s = l.trim();
    if (!s) i++;
    else if (s.startsWith("```")) {
      let j = i + 1;
      while (j < lines.length && lines[j]!.trim() !== "```") j++;
      if (j === lines.length) throw new DocError(`The command box “${s}” is not closed. Add a line with only \`\`\` after it.`);
      out.push(`<pre data-on="${attr(s.slice(3).trim() || "Text")}">${literal(lines.slice(i + 1, j).join("\n"))}</pre>`);
      i = j + 1;
    } else if (s === ":::") throw new DocError("There is a ::: line that does not close anything. Remove it.");
    else if (s.startsWith(":::")) {
      const [inner, end] = container(lines, i);
      out.push(special(s, inner));
      i = end;
    } else if (s.startsWith("{{")) {
      let j = i;
      while (j < lines.length - 1 && !lines[j]!.includes("}}")) j++;
      out.push(lines.slice(i, j + 1).join("\n"));
      i = j + 1;
    } else if (BLOCK.test(s)) {
      let j = i, pre = false;
      for (; j < lines.length && (lines[j]!.trim() || pre); j++) pre = lines[j]!.lastIndexOf("<pre") > lines[j]!.lastIndexOf("</pre>") || (pre && !lines[j]!.includes("</pre>"));
      out.push(lines.slice(i, j).join("\n"));
      i = j;
    } else if (/^#{1,4} /.test(s)) {
      const marks = s.indexOf(" "), level = marks < 3 ? 2 : 3;
      const [t, id] = headingId(s.slice(marks + 1).trim());
      out.push(`<h${level}${id ? ` id="${id}"` : ""}>${inline(t)}</h${level}>`);
      i++;
    } else if (/^-{3,}$/.test(s)) {
      out.push("<hr>");
      i++;
    } else if (s.includes("|") && /-.*\||\|.*-/.test(lines[i + 1] ?? "") && RULE.test(lines[i + 1]!.trim())) {
      const head = cells(s), rows: string[][] = [];
      for (i += 2; i < lines.length && lines[i]!.includes("|") && lines[i]!.trim(); i++) {
        const row = cells(lines[i]!);
        rows.push(head.map((_, n) => row[n] ?? ""));
      }
      out.push(
        `<div class="table"><table><thead><tr>${head.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>` +
          rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("") + "</tbody></table></div>",
      );
    } else if (ITEM.test(l)) {
      const [h, end] = listing(lines, i);
      out.push(h);
      i = end;
    } else if (s.startsWith(">")) {
      let j = i;
      while (j < lines.length && lines[j]!.trim().startsWith(">")) j++;
      out.push(`<div class="note">${blocks(lines.slice(i, j).map((x) => x.replace(/^\s*> ?/, "")))}</div>`);
      i = j;
    } else {
      const m = /^!\[([^\]]*)\]\(([^\s()]+)(?:\s+"([^"]*)")?\)$/.exec(s);
      if (m) {
        out.push(picture(m[1]!, m[2]!, m[3] ?? ""));
        i++;
        continue;
      }
      let j = i + 1;
      while (j < lines.length && lines[j]!.trim() && !STARTS.test(lines[j]!)) j++;
      out.push(`<p>${inline(lines.slice(i, j).map((x) => x.trim()).join("\n"))}</p>`);
      i = j;
    }
  }
  return out.join("\n");
}

export function toHtml(source: string): string {
  let fence = false;
  const lines = source.replaceAll("\r\n", "\n").replaceAll("\0", "").split("\n").map((l) => {
    if (l.trim().startsWith("```")) fence = !fence;
    else if (!fence) return l.replace(/^[\t ]+/, (m) => m.replaceAll("\t", "  ")); // tabs inside a command box are part of the command
    return l;
  });
  return blocks(lines);
}
