/** Sends email through an ordinary mailbox, such as no-reply@forktrix.com on Titan. */
import { connect } from "cloudflare:sockets";
import type { Env } from "./env.ts";

export interface Mail { to: string; subject: string; text: string; html: string }

const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const wrap = (s: string) => b64(s).replace(/.{76}/g, "$&\r\n");
const ADDRESS = /^[^\s<>"',;:\\()[\]]+@[^\s<>"',;:\\()[\]]+$/;

export function message(from: string, m: Mail, id: string, date = new Date()): string {
  const part = (type: string, body: string) => `--${id}\r\nContent-Type: ${type}; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${wrap(body)}\r\n`;
  return [
    `From: Forktrix <${from}>`, `To: <${m.to}>`, `Subject: =?utf-8?B?${b64(m.subject)}?=`, `Date: ${date.toUTCString().replace("GMT", "+0000")}`,
    `Message-ID: <${id}@${from.split("@")[1]}>`, "MIME-Version: 1.0", `Content-Type: multipart/alternative; boundary="${id}"`, "",
    part("text/plain", m.text) + part("text/html", m.html) + `--${id}--`,
  ].join("\r\n");
}

async function smtp(env: Env, m: Mail): Promise<void> {
  const from = env.SMTP_USER!, port = Number(env.SMTP_PORT ?? 465), local = env.DEV === "yes" && env.SMTP_HOST === "127.0.0.1";
  if (!ADDRESS.test(m.to) || m.to.length > 254) throw new Error("not an email address");
  // Only a test mailbox on this computer may be used without encryption.
  const socket = connect({ hostname: env.SMTP_HOST!, port }, { secureTransport: local ? "off" : "on", allowHalfOpen: false });
  const reader = socket.readable.getReader(), writer = socket.writable.getWriter(), decoder = new TextDecoder();
  let buffer = "";
  const reply = async (want: string) => {
    // A reply ends with a line that has a space, not a dash, after its number.
    for (;;) {
      const end = /^(\d{3}) .*\r\n/m.exec(buffer);
      if (end) {
        buffer = buffer.slice(end.index + end[0].length);
        if (!end[1]!.startsWith(want)) throw new Error(`mail server answered ${end[1]}`);
        return;
      }
      const { value, done } = await reader.read();
      if (done) throw new Error("mail server closed the connection");
      buffer += decoder.decode(value, { stream: true });
    }
  };
  const say = async (line: string, want: string) => {
    await writer.write(new TextEncoder().encode(line + "\r\n"));
    await reply(want);
  };
  try {
    await reply("220");
    await say(`EHLO ${from.split("@")[1]}`, "250");
    await say(`AUTH PLAIN ${b64(`\0${from}\0${env.SMTP_PASSWORD}`)}`, "235");
    await say(`MAIL FROM:<${from}>`, "250");
    await say(`RCPT TO:<${m.to}>`, "25");
    await say("DATA", "354");
    await say(`${message(from, m, crypto.randomUUID())}\r\n.`, "250"); // base64 lines never begin with a dot
    await writer.write(new TextEncoder().encode("QUIT\r\n"));
  } finally {
    await socket.close().catch(() => {});
  }
}

export const mailReady = (env: Env) => !!(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD);

export async function send(env: Env, m: Mail): Promise<void> {
  if (!mailReady(env)) {
    if (env.DEV === "yes") return console.log(`\n--- Email to ${m.to} ---\n${m.subject}\n${m.text}\n---\n`);
    throw new Error("No mailbox is set up");
  }
  const slow = new Promise<never>((_, no) => setTimeout(() => no(new Error("mail server took too long")), 20_000));
  await Promise.race([smtp(env, m), slow]);
}

const REASON = {
  "sign-in": ["is your Forktrix sign-in code", "Use this code to sign in to Forktrix."],
  "forget-password": ["resets your Forktrix password", "Use this code to choose a new password."],
} as const;

export function codeMail(to: string, code: string, type: string): Mail {
  const [subject, line] = REASON[type as keyof typeof REASON] ?? REASON["sign-in"];
  const end = "It works for 10 minutes. If you did not ask for it, ignore this email and do not share the code. Nobody at Forktrix will ever ask you for it.";
  return {
    to,
    subject: `${code} ${subject}`,
    text: `${line}\n\n${code}\n\n${end}\n`,
    html: `<div style="font:16px/1.6 Helvetica,Arial,sans-serif;color:#17191c;max-width:460px;margin:0 auto;padding:32px 20px"><p style="margin:0 0 24px;font-weight:700">Forktrix</p><p style="margin:0">${line}</p><p style="margin:24px 0;font:700 32px/1.2 Menlo,Consolas,monospace;letter-spacing:6px">${code}</p><p style="margin:0;font-size:14px;color:#5b6168">${end}</p></div>`,
  };
}
