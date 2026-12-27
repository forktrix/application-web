/**
 * Films the front page's 3D story into public/story-wide.bin and public/story-tall.bin (see web/src/film.ts),
 * and takes its still pictures: poster.webp, poster-phone.webp and social.jpg (for shared links).
 * Run `npm run build` first, then `npm run film`, then build again. Needs Google Chrome; CHROME= names another one.
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";

const root = resolve(import.meta.dirname, ".."), dist = join(root, "dist");
const types: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".woff2": "font/woff2" };
const server = createServer((q, r) => {
  const p = new URL(q.url!, "http://x").pathname, f = join(dist, p === "/" ? "index.html" : p);
  if (!existsSync(f) || statSync(f).isDirectory()) return void r.writeHead(404).end();
  r.writeHead(200, { "content-type": types[extname(f)] ?? "application/octet-stream" }).end(readFileSync(f));
}).listen(0, "127.0.0.1");
await new Promise((r) => server.on("listening", r));
const site = `http://127.0.0.1:${(server.address() as { port: number }).port}/`;

// The five resting places first, then the steps between them, ever finer.
const order = [8, 16, 24, 32, 4, 12, 20, 28, 2, 6, 10, 14, 18, 22, 26, 30, ...Array.from({ length: 16 }, (_, i) => i * 2 + 1)];

async function film(name: string, poster: string, port: number, width: number, height: number, scale: number, quality: number) {
  const profile = mkdtempSync(join(tmpdir(), "forktrix-film-"));
  const chrome = spawn(process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--no-first-run", "--hide-scrollbars", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
  try {
    let tab: { webSocketDebuggerUrl: string } | undefined;
    for (let i = 0; !tab && i < 100; i++) tab = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" }).then((r) => r.json() as Promise<typeof tab>).catch(() => new Promise<undefined>((r) => setTimeout(() => r(undefined), 100)));
    const ws = new WebSocket(tab!.webSocketDebuggerUrl), waiting = new Map<number, (v: any) => void>();
    await new Promise((r) => (ws.onopen = r));
    let id = 0;
    ws.onmessage = (m) => { const d = JSON.parse(String(m.data)); waiting.get(d.id)?.(d.result); waiting.delete(d.id); };
    const send = (method: string, params = {}) => new Promise<any>((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const js = async (expression: string) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result?.value;
    await send("Page.enable");
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: false });
    // Time stands still, so nothing sways or blinks from one picture to the next.
    await send("Page.addScriptToEvaluateOnNewDocument", { source: "const real = requestAnimationFrame; window.frame = () => new Promise((r) => real(() => real(r))); window.requestAnimationFrame = (f) => real(() => f(0));" });
    await send("Page.navigate", { url: site });
    for (let i = 0; !(await js("!!document.querySelector('canvas.scene')?.machine")); i++) {
      if (i > 300) throw new Error("The 3D scene did not start");
      await new Promise((r) => setTimeout(r, 100));
    }
    if (width > height) {
      await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
      await js(`dispatchEvent(new Event("resize")); new Promise((r) => setTimeout(r, 900))`);
      writeFileSync(join(root, "public/social.jpg"), Buffer.from((await send("Page.captureScreenshot", { format: "jpeg", quality: 86 })).data, "base64"));
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: false });
      await js(`dispatchEvent(new Event("resize")); frame()`);
    }
    await js(`document.head.append(Object.assign(document.createElement("style"), { textContent: ".bar,.beats,.tags,.poster,.film{display:none!important}.stage canvas{opacity:1!important;transition:none!important}" })); document.querySelector("canvas.scene").machine.play(false)`);
    const shoot = async (format: string, quality: number) => Buffer.from((await send("Page.captureScreenshot", { format, quality })).data, "base64");
    const size = (deviceScaleFactor: number) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile: false }).then(() => js("dispatchEvent(new Event('resize')); frame()"));
    await size(2);
    await js(`document.querySelector("canvas.scene").machine.set(0, true); frame()`);
    writeFileSync(join(root, "public", poster), await shoot("webp", 72));
    await size(scale);
    const pictures: Buffer[] = [];
    for (const at of order) {
      await js(`document.querySelector("canvas.scene").machine.set(${at / 8}, true); frame()`);
      pictures.push(await shoot("webp", quality));
    }
    const head = Buffer.alloc(1 + order.length * 5);
    head.writeUInt8(order.length, 0);
    order.forEach((at, i) => { head.writeUInt8(at, 1 + i * 5); head.writeUInt32LE(pictures[i]!.length, 2 + i * 5); });
    const all = Buffer.concat([head, ...pictures]);
    writeFileSync(join(root, "public", name), all);
    console.log(`${name}: ${order.length} pictures, ${Math.round(all.length / 1024)} KB; the first four ${Math.round(pictures.slice(0, 4).reduce((n, p) => n + p.length, 0) / 1024)} KB`);
  } finally {
    chrome.kill();
    await new Promise((r) => setTimeout(r, 500));
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}
await Promise.all([film("story-wide.bin", "poster.webp", 9571, 1440, 900, 0.8, 50), film("story-tall.bin", "poster-phone.webp", 9572, 390, 844, 1.5, 50)]);
process.exit(0);
