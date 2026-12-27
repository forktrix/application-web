/** The front page: the scroll story, the product screens and the latest updates. */
import { $, $$ } from "./common.ts";
import type { Machine } from "./scene.ts";
import { sky, STACKED } from "./layout.ts";
import { createFilm, type Film } from "./film.ts";

const stacked = matchMedia(STACKED), story = $(".story"), stage = $(".stage"), beats = $$(".beat"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
let machine: Machine | null = null;
// Until the 3D is here, which takes a while on a first visit, a small film of it follows the scrolling.
let film: Film | null = createFilm($<HTMLImageElement>(".poster", stage), stacked.matches ? "/story-tall.bin" : "/story-wide.bin", still, () => scrolled());

const texts = beats.map((b) => b.querySelector<HTMLElement>(":scope > div") ?? b);

/** 0 at the top, and a whole number each time a text reaches its place: mid-screen, or below the picture on a phone. */
function position(): number {
  const place = innerHeight * (stacked.matches ? 0.8 : 0.5), mid = scrollY + place;
  const stops = texts.map((x, i) => (i ? x.getBoundingClientRect().top + scrollY + x.offsetHeight / 2 : place));
  if (mid <= stops[0]!) return 0;
  for (let i = 1; i < stops.length; i++) if (mid < stops[i]!) return i - 1 + (mid - stops[i - 1]!) / (stops[i]! - stops[i - 1]!);
  return stops.length - 1;
}

function scrolled() {
  if (document.body.classList.contains("no3d")) {
    texts.forEach((x) => [x, ...x.children as HTMLCollectionOf<HTMLElement>].forEach((e) => (e.style.opacity = "")));
    document.body.dataset.tone = scrollY < 60 ? "paper" : "light";
    return;
  }
  const t = position(), past = story.getBoundingClientRect().bottom < 60;
  machine?.set(t);
  film?.set(t);
  const seen = film ? film.shown() : t;
  if (!machine) sky(seen); // the colours follow the picture that is really there
  document.body.dataset.tone = past ? "light" : seen < 3.5 ? "paper" : "dark";
  // A text fades as it leaves, so it never sits on top of the machine.
  const part = (n: number) => Math.max(0, Math.min(1, n));
  texts.forEach((x, i) => {
    x.style.opacity = String(i === 4 && t >= 4 ? 1 : part((0.52 - Math.abs(t - i)) / 0.2));
    // On a phone the machine is above the words: each line is gone before it reaches it.
    for (const line of x.children as HTMLCollectionOf<HTMLElement>) line.style.opacity = stacked.matches ? String(Math.max(i ? 0 : 1 - scrollY / 60, part((line.getBoundingClientRect().top / innerHeight - (i ? 0.52 : 0.47)) / 0.03))) : "";
  });
}
addEventListener("scroll", scrolled, { passive: true });
scrolled();

/** One lost download must not cost the visitor the animation: try again after 1, 2 and 4 seconds. */
async function retry<T>(get: (attempt: number, last: unknown) => Promise<T>): Promise<T> {
  for (let n = 0, last: unknown; ; n++) {
    try { return await get(n, last); } catch (e) {
      if (n === 3) throw e;
      last = e;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** n));
    }
  }
}
// The film goes first: it is what people see meanwhile. A slow one does not hold up the rest for long.
const first = Promise.race([film.whole, new Promise((r) => setTimeout(r, 2500))]);
// Some browsers remember a failed import for as long as the page is open, so a new try needs a new address. The error names the old one.
const code = first.then(() => retry<typeof import("./scene.ts")>((n, last) => {
  const url = n ? /https?:\/\/[^\s?]+\.js/.exec(String(last))?.[0] : undefined;
  return url ? import(/* @vite-ignore */ `${url}?retry=${n}`) : import("./scene.ts");
}));
const model = first.then(() => retry(async () => {
  const r = await fetch("/models/board.glb");
  if (!r.ok) throw new Error(`The model answered ${r.status}`);
  return r.arrayBuffer();
}));
// Only the lettering on the machine needs it, so go on without it.
const font = Promise.race([document.fonts.load('700 100px "Archivo Wide"').catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
model.catch(() => {}); // start() reports it

async function start() {
  const [{ createMachine }, board] = await Promise.all([code, model, font]);
  const canvas = $<HTMLCanvasElement>(".scene", stage);
  machine = await createMachine(canvas, $$(".tag", stage), still, board);
  Object.assign(canvas, { machine }); // for scripts/film.ts
  machine.set(position(), true); // take over where the film is
  machine.play(true);
  document.body.classList.add("ready3d");
  setTimeout(() => { film?.stop(); film = null; scrolled(); }, 600); // once the 3D has faded in over it
  addEventListener("resize", () => { machine!.resize(); scrolled(); });
  if (matchMedia("(pointer: fine)").matches) story.addEventListener("pointermove", (e) => machine!.point((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), { passive: true });
  let seen = true;
  new IntersectionObserver(([e]) => { seen = e!.isIntersecting; machine!.play(seen && !document.hidden); }).observe(story);
  document.addEventListener("visibilitychange", () => machine!.play(seen && !document.hidden));
}
// The words come first. Without 3D support, the picture of the server stays.
const soon = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 200));
// The limit matters: someone who scrolls at once keeps the browser busy, and it would wait and wait.
soon(() => start().catch(async (e) => {
  machine = null;
  // The film tells the same story, so it stays. Without it, the words get a plain page.
  if (!(await film?.whole)) { film?.stop(); film = null; document.body.classList.add("no3d"); }
  scrolled();
  console.info("3D is not available here:", e instanceof Error ? e.message : e);
}), { timeout: 500 });

// Product screens
const tabs = $$<HTMLButtonElement>(".picks button");
const show = (tab: HTMLButtonElement) => tabs.forEach((x) => {
  const on = x === tab;
  x.setAttribute("aria-selected", String(on));
  x.tabIndex = on ? 0 : -1;
  document.getElementById(x.getAttribute("aria-controls")!)!.hidden = !on;
});
tabs.forEach((x, i) => {
  x.onclick = () => show(x);
  x.onkeydown = (e) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = tabs[(i + step + tabs.length) % tabs.length]!;
    show(next);
    next.focus();
  };
});

// Latest updates, as published in the docs
void fetch("/docs/latest.json").then((r) => r.json()).then((list: { title: string; date: string; url: string }[]) => {
  if (!list.length) return;
  $(".news ul").append(...list.map((u) => {
    const a = Object.assign(document.createElement("a"), { href: u.url });
    a.append(Object.assign(document.createElement("time"), { textContent: u.date }), u.title);
    const li = document.createElement("li");
    li.append(a);
    return li;
  }));
  $(".news").hidden = false;
}).catch(() => {});
