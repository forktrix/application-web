/** Sign in, create an account, sign in with a code, and choose a new password. */
import { $, $$, me } from "./common.ts";
import { auth, Problem } from "./api.ts";

type Mode = "in" | "create" | "code" | "reset" | "enter-in" | "enter-new" | "enter-reset";
const form = $<HTMLFormElement>("#form"), problem = $("#problem"), go = $<HTMLButtonElement>("#go"), others = $("#others");
const field = (n: string) => form.elements.namedItem(n) as HTMLInputElement;
let mode: Mode = "in", google = false;

// Only a place on this site; never an address somebody else put in the link.
const wanted = new URLSearchParams(location.search).get("next") ?? "", next = /^\/(?![/\\])/.test(wanted) ? new URL(wanted, location.origin) : null;
const home = next?.origin === location.origin ? next.href : "/account";
const done = () => location.replace(home);

const TEXT: Record<Mode, { title: string; intro: string; go: string; links: [string, Mode | "again"][] }> = {
  in: { title: "Sign in", intro: "", go: "Sign in", links: [["Email me a code instead", "code"], ["I forgot my password", "reset"], ["Create an account", "create"]] },
  create: { title: "Create your account", intro: "You do not need one to install or use Forktrix.", go: "Create account", links: [["I already have an account", "in"]] },
  code: { title: "Sign in with a code", intro: "We will email you six digits. No password needed.", go: "Email me a code", links: [["Use my password", "in"]] },
  reset: { title: "Choose a new password", intro: "First, we will email you a code to check that it is you.", go: "Email me a code", links: [["Back to sign in", "in"]] },
  "enter-in": { title: "Check your email", intro: "", go: "Sign in", links: [["Send a new code", "again"], ["Use another address", "code"]] },
  "enter-new": { title: "Confirm your email", intro: "", go: "Finish", links: [["Send a new code", "again"], ["Use another address", "create"]] },
  "enter-reset": { title: "Choose a new password", intro: "", go: "Save password", links: [["Send a new code", "again"], ["Back to sign in", "in"]] },
};

function show(m: Mode) {
  mode = m;
  const t = TEXT[m], entering = m.startsWith("enter");
  $("#title").textContent = t.title;
  $("#intro").textContent = !entering ? t.intro : m === "enter-reset" ? `If ${email()} has an account, a code is on its way. It works for 10 minutes.` : `We sent six digits to ${email()}. They work for 10 minutes.`;
  go.textContent = t.go;
  for (const e of $$("[data-for]")) e.hidden = !e.dataset.for!.split(" ").includes(m);
  $("#google").hidden = $(".or").hidden = !google || !["in", "create"].includes(m);
  field("password").autocomplete = m === "in" ? "current-password" : "new-password";
  $("#pass-label").textContent = m === "enter-reset" ? "New password" : "Password";
  field("otp").value = "";
  if (!["in", "create", "enter-new"].includes(m)) field("password").value = "";
  problem.hidden = true;
  others.replaceChildren(...t.links.map(([text, to]) => Object.assign(document.createElement("button"), { type: "button", textContent: text, onclick: () => (to === "again" ? void again() : show(to)) })));
  const first = $$<HTMLInputElement>("input", form).find((i) => i.offsetParent && !i.value);
  first?.focus();
}

function fail(e: unknown) {
  problem.textContent = e instanceof Problem ? e.message : "That did not work. Try again in a minute.";
  problem.hidden = false;
}

const email = () => field("email").value.trim();
const sendCode = () => auth("email-otp/send-verification-otp", { email: email(), type: "sign-in" });
const askReset = () => auth("email-otp/request-password-reset", { email: email() });

async function again() {
  try {
    await (mode === "enter-reset" ? askReset() : sendCode());
    $("#intro").textContent = `A new code is on its way to ${email()}. Older codes no longer work.`;
    problem.hidden = true;
  } catch (e) { fail(e); }
}

/** An account that already has a password keeps it. A missing one can be added on the account page. */
const addPassword = (password: string) => fetch("/api/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) }).catch(() => {});

async function submit() {
  const password = field("password").value, otp = field("otp").value.replace(/\D/g, "");
  if (!/^\S+@\S+\.\S+$/.test(email())) throw new Problem("Type your email address.");
  if (mode === "create" && !field("name").value.trim()) throw new Problem("Type your name.");
  if (["create", "enter-reset"].includes(mode) && password.length < 10) throw new Problem("The password needs at least 10 characters.");
  if (mode === "in" && !password) throw new Problem("Type your password, or ask for a code instead.");
  if (mode.startsWith("enter") && otp.length !== 6) throw new Problem("Type the six digits from the email.");
  switch (mode) {
    case "in":
      await auth("sign-in/email", { email: email(), password });
      return done();
    case "create":
      await sendCode();
      return show("enter-new");
    case "code": await sendCode(); return show("enter-in");
    case "reset": await askReset(); return show("enter-reset");
    case "enter-in": await auth("sign-in/email-otp", { email: email(), otp }); return done();
    case "enter-new":
      await auth("sign-in/email-otp", { email: email(), otp, name: field("name").value.trim() });
      await addPassword(password);
      return done();
    case "enter-reset":
      await auth("email-otp/reset-password", { email: email(), otp, password });
      await auth("sign-in/email", { email: email(), password });
      return done();
  }
}

form.onsubmit = async (e) => {
  e.preventDefault();
  problem.hidden = true;
  go.disabled = true;
  try { await submit(); } catch (x) { fail(x); } finally { go.disabled = false; }
};
$("#google").onclick = async () => {
  try {
    const { url } = await auth<{ url: string }>("sign-in/social", { provider: "google", callbackURL: home, errorCallbackURL: "/sign-in?problem=google" });
    location.href = url;
  } catch (e) { fail(e); }
};

const asked = location.hash.slice(1) as Mode;
show(asked === "create" || asked === "reset" || asked === "code" ? asked : "in");
if (new URLSearchParams(location.search).get("problem") === "google") fail(new Problem("Google sign-in did not finish. Try again, or use your email."));
void fetch("/api/options").then((r) => r.json()).then((o: { google: boolean }) => { google = o.google; $("#google").hidden = $(".or").hidden = !google || !["in", "create"].includes(mode); }).catch(() => {});
void me.then((m) => { if (m && !asked) done(); });
