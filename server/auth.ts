/** Accounts: Google, email with a password, and codes sent by email. */
import { betterAuth } from "better-auth";
import { emailOTP } from "better-auth/plugins";
import type { Env } from "./env.ts";
import { codeMail, send } from "./mail.ts";

const MAILS_PER_HOUR = 6;

/** Stops anyone from filling somebody's inbox with codes. */
async function mayMail(env: Env, email: string): Promise<boolean> {
  const now = Math.floor(Date.now() / 1000);
  const [, , count] = await env.DB.batch<{ n: number }>([
    env.DB.prepare("DELETE FROM mail_log WHERE at < ?").bind(now - 3600),
    env.DB.prepare("INSERT INTO mail_log (email, at) VALUES (?, ?)").bind(email, now),
    env.DB.prepare("SELECT count(*) AS n FROM mail_log WHERE email = ?").bind(email),
  ]);
  return count!.results[0]!.n <= MAILS_PER_HOUR;
}

export function createAuth(env: Env, later: (p: Promise<unknown>) => void) {
  const google = !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  return betterAuth({
    appName: "Forktrix",
    baseURL: env.SITE_URL,
    basePath: "/api/auth",
    secret: env.BETTER_AUTH_SECRET,
    database: env.DB,
    // An account begins with a code from the email, never with a password alone. Otherwise someone
    // could register another person's address first and wait with their own password on it.
    emailAndPassword: { enabled: true, disableSignUp: true, requireEmailVerification: true, minPasswordLength: 10, maxPasswordLength: 128, revokeSessionsOnPasswordReset: true },
    socialProviders: google ? { google: { clientId: env.GOOGLE_CLIENT_ID!, clientSecret: env.GOOGLE_CLIENT_SECRET!, prompt: "select_account" } } : {},
    account: { encryptOAuthTokens: true },
    user: {
      additionalFields: { role: { type: "string", required: false, input: false } }, // "editor", set only by an owner
      deleteUser: { enabled: true },
    },
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: {
        "/email-otp/send-verification-otp": { window: 60, max: 4 },
        "/email-otp/request-password-reset": { window: 60, max: 4 },
        "/sign-in/email": { window: 60, max: 8 },
        "/sign-in/email-otp": { window: 60, max: 8 },
      },
    },
    advanced: { ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] }, backgroundTasks: { handler: later } },
    telemetry: { enabled: false },
    plugins: [
      emailOTP({
        expiresIn: 600,
        allowedAttempts: 5,
        storeOTP: "hashed",
        async sendVerificationOTP({ email, otp, type }) {
          // Not awaited, so an answer never shows whether an account exists.
          later((async () => {
            if (await mayMail(env, email)) await send(env, codeMail(email, otp, type));
          })().catch((e) => console.error("Email was not sent:", e instanceof Error ? e.message : e)));
        },
      }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
export interface Person { id: string; name: string; email: string; role: "owner" | "editor" | "reader" }

export const owners = (env: Env) => (env.OWNER_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);

/** Who is asking. An address counts only after its owner has confirmed it. */
export async function person(auth: Auth, env: Env, headers: Headers): Promise<Person | null> {
  const s = await auth.api.getSession({ headers, query: { disableCookieCache: true } });
  if (!s) return null;
  const { id, name, email, emailVerified } = s.user, role = (s.user as { role?: string | null }).role;
  return { id, name, email, role: emailVerified && owners(env).includes(email.toLowerCase()) ? "owner" : emailVerified && role === "editor" ? "editor" : "reader" };
}
