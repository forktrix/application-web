/** Talks to the sign-in server and turns its answers into plain sentences. */
const SAY: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "That email and password do not match. Check both, or ask for a code instead.",
  INVALID_EMAIL: "That does not look like an email address.",
  INVALID_OTP: "That code is not right. Check the newest email from us.",
  OTP_EXPIRED: "That code has expired. Ask for a new one.",
  TOO_MANY_ATTEMPTS: "Too many wrong codes. Ask for a new one.",
  PASSWORD_TOO_SHORT: "The password needs at least 10 characters.",
  PASSWORD_TOO_LONG: "The password can have up to 128 characters.",
  INVALID_PASSWORD: "That password is not right.",
  SESSION_EXPIRED: "For safety, sign out and sign in again before doing this.",
  SESSION_NOT_FRESH: "For safety, sign out and sign in again before doing this.",
};
export class Problem extends Error { constructor(message: string, public code = "") { super(message); } }

export async function auth<T = any>(path: string, body?: object): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`/api/auth/${path}`, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {});
  } catch {
    throw new Problem("No connection. Check your internet and try again.");
  }
  const d = await r.json().catch(() => null);
  if (r.status === 429) throw new Problem("Too many tries. Wait a minute, then try again.");
  if (!r.ok) throw new Problem(SAY[d?.code] ?? "That did not work. Try again in a minute.", d?.code ?? "");
  return d;
}
