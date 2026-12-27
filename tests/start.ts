/** Starts the finished site on a spare port, with an empty database and a pretend mailbox. */
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer, type AddressInfo, type Server, type Socket } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const root = join(import.meta.dirname, ".."), OWNER = "owner@example.com";
const wrangler = join(root, "node_modules/.bin/wrangler");
const listen = (s: Server) => new Promise<number>((ok) => s.listen(0, "127.0.0.1", () => ok((s.address() as AddressInfo).port)));
export const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface Letter { login: string; from: string; to: string; raw: string; code: string; subject: string }

/** Speaks just enough of the mail protocol to accept a letter, in small pieces, as real servers do. */
function mailbox(letters: Letter[]): Server {
  return createServer((c: Socket) => {
    let text = "", data = false, login = "", from = "", to = "";
    c.on("error", () => {});
    c.write("220 test ");
    c.write("ready\r\n");
    c.on("data", (d) => {
      text += d.toString("latin1");
      for (;;) {
        const end = text.indexOf(data ? "\r\n.\r\n" : "\r\n");
        if (end < 0) return;
        const line = text.slice(0, end);
        text = text.slice(end + (data ? 5 : 2));
        if (data) {
          data = false;
          const decode = (s: string) => Buffer.from(s, "base64").toString(), body = decode(line.split("\r\n\r\n")[2]!.split("\r\n--")[0]!);
          letters.push({ login, from, to, raw: line, code: /\b\d{6}\b/.exec(body)![0], subject: decode(/=\?utf-8\?B\?(.*?)\?=/.exec(line)![1]!) });
          c.write("250 taken\r\n");
        } else if (line.startsWith("EHLO")) c.write("250-test\r\n250-SIZE 1000000\r\n250 AUTH PLAIN\r\n");
        else if (line.startsWith("AUTH PLAIN ")) { login = Buffer.from(line.slice(11), "base64").toString(); c.write("235 ok\r\n"); }
        else if (line.startsWith("MAIL FROM:")) { from = line.slice(10); c.write("250 ok\r\n"); }
        else if (line.startsWith("RCPT TO:")) { to = line.slice(8).replace(/[<>]/g, ""); c.write("250 ok\r\n"); }
        else if (line === "DATA") { data = true; c.write("354 go on\r\n"); }
        else if (line === "QUIT") c.end("221 bye\r\n");
        else c.write("500 what?\r\n");
      }
    });
  });
}

export async function start() {
  const letters: Letter[] = [], box = mailbox(letters), mailPort = await listen(box);
  const spare = createServer(), port = await listen(spare);
  await new Promise((ok) => spare.close(ok));
  const at = `http://127.0.0.1:${port}`, dir = mkdtempSync(join(tmpdir(), "forktrix-web-"));
  const sql = (command: string) => {
    const r = spawnSync(wrangler, ["d1", "execute", "forktrix", "--local", "--persist-to", dir, "--json", "--command", command], { cwd: root, encoding: "utf8" });
    if (r.status) throw new Error(r.stderr || r.stdout);
    return JSON.parse(r.stdout)[0].results as any[];
  };
  const m = spawnSync(wrangler, ["d1", "migrations", "apply", "forktrix", "--local", "--persist-to", dir], { cwd: root, encoding: "utf8" });
  if (m.status) throw new Error(m.stderr || m.stdout);
  const vars = { SITE_URL: at, DEV: "yes", OWNER_EMAILS: OWNER, BETTER_AUTH_SECRET: crypto.randomUUID() + crypto.randomUUID(), SMTP_HOST: "127.0.0.1", SMTP_PORT: String(mailPort), SMTP_USER: "no-reply@example.com", SMTP_PASSWORD: "pretend", GOOGLE_CLIENT_ID: "test-id", GOOGLE_CLIENT_SECRET: "test" };
  const p = spawn(wrangler, ["dev", "--port", String(port), "--ip", "127.0.0.1", "--persist-to", dir, "--show-interactive-dev-session=false", ...Object.entries(vars).flatMap(([k, v]) => ["--var", `${k}:${v}`])], { cwd: root, detached: true });
  let log = "";
  p.stdout.on("data", (d) => (log += d));
  p.stderr.on("data", (d) => (log += d));
  const stop = () => {
    try { process.kill(-p.pid!, "SIGTERM"); } catch { /* already gone */ }
    box.close();
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };
  for (let i = 0; ; i++) {
    if (await fetch(`${at}/api/options`).then((r) => r.ok, () => false)) break;
    if (i > 200 || p.exitCode !== null) { stop(); throw new Error(`The site did not start.\n${log}`); }
    await wait(100);
  }
  return { at, letters, sql, stop, log: () => log };
}
export type Site = Awaited<ReturnType<typeof start>>;

/** One browser: keeps its cookies and sends the headers a browser would. */
export class Visitor {
  cookies = new Map<string, string>();
  private site: Site;
  private ip: string;
  constructor(site: Site, ip: string) { this.site = site; this.ip = ip; }
  async ask(path: string, body?: unknown, headers: Record<string, string> = {}) {
    const r = await fetch(this.site.at + path, {
      method: body === undefined ? "GET" : "POST", redirect: "manual", body: body === undefined ? undefined : JSON.stringify(body),
      headers: { "Content-Type": "application/json", Origin: this.site.at, "CF-Connecting-IP": this.ip, Cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; "), ...headers },
    });
    for (const c of r.headers.getSetCookie()) {
      const [k, v] = c.split(";")[0]!.split(/=(.*)/s);
      if (v && !/max-age=0/i.test(c)) this.cookies.set(k!, v); else this.cookies.delete(k!);
    }
    const text = await r.text();
    let data: any = null;
    try { data = JSON.parse(text); } catch { /* a page */ }
    return { status: r.status, text, data, headers: r.headers };
  }
  async code(email: string, path = "send-verification-otp") {
    const before = this.site.letters.length;
    const r = await this.ask(`/api/auth/email-otp/${path}`, path === "send-verification-otp" ? { email, type: "sign-in" } : { email });
    if (r.status !== 200) throw new Error(`${r.status} ${r.text}`);
    for (let i = 0; i < 50; i++) {
      const l = this.site.letters.slice(before).find((x) => x.to === email);
      if (l) return l.code;
      await wait(60);
    }
    throw new Error(`no email arrived for ${email}`);
  }
  async signIn(email: string, name = "Someone") {
    const r = await this.ask("/api/auth/sign-in/email-otp", { email, otp: await this.code(email), name });
    if (r.status !== 200) throw new Error(r.text);
    return this;
  }
}
