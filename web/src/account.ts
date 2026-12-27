import { $, me } from "./common.ts";
import { auth, Problem } from "./api.ts";

interface Session { token: string; userAgent?: string; updatedAt: string }
const problem = $("#problem");
const act = (f: () => Promise<unknown>) => async (e?: Event) => {
  e?.preventDefault();
  problem.hidden = true;
  try { await f(); } catch (x) { problem.textContent = x instanceof Problem ? x.message : "That did not work. Try again in a minute."; problem.hidden = false; }
};

/** "Chrome on macOS", as far as the browser says. */
function device(agent = ""): string {
  const browser = /Edg\//.test(agent) ? "Edge" : /OPR\//.test(agent) ? "Opera" : /Firefox\//.test(agent) ? "Firefox" : /Chrome\//.test(agent) ? "Chrome" : /Safari\//.test(agent) ? "Safari" : "A browser";
  const system = /iPhone|iPad/.test(agent) ? "iPhone or iPad" : /Android/.test(agent) ? "Android" : /Mac OS X/.test(agent) ? "macOS" : /Windows/.test(agent) ? "Windows" : /Linux/.test(agent) ? "Linux" : "";
  return system ? `${browser} on ${system}` : browser;
}

async function places() {
  const [list, now] = await Promise.all([auth<Session[]>("list-sessions"), auth<{ session: Session }>("get-session")]);
  $("#places").replaceChildren(...list.sort((a) => (a.token === now.session.token ? -1 : 1)).map((s) => {
    const li = document.createElement("li"), here = s.token === now.session.token;
    li.append(Object.assign(document.createElement("span"), { textContent: device(s.userAgent) }), Object.assign(document.createElement("small"), { textContent: here ? "This browser" : `Last used ${new Date(s.updatedAt).toLocaleDateString([], { dateStyle: "medium" })}` }));
    if (!here) li.append(Object.assign(document.createElement("button"), { type: "button", textContent: "Sign out", onclick: act(async () => { await auth("revoke-session", { token: s.token }); await places(); }) }));
    return li;
  }));
}

const m = await me;
if (!m) location.replace("/sign-in");
else {
  $("#content").hidden = false;
  $("#who").textContent = m.email;
  $("#editor").hidden = m.role === "reader";
  const name = $<HTMLInputElement>("#name input");
  name.value = m.name;
  $("#name").onsubmit = act(async () => {
    await auth("update-user", { name: name.value.trim() });
    const b = $("#name button");
    b.textContent = "Saved";
    setTimeout(() => (b.textContent = "Save"), 1600);
  });
  $("#out").onclick = act(async () => { await auth("sign-out", {}); location.replace("/"); });
  $("#delete").onclick = () => {
    const d = $<HTMLDialogElement>("#sure");
    d.returnValue = "";
    d.showModal();
    d.onclose = act(async () => { if (d.returnValue === "yes") { await auth("delete-user", {}); location.replace("/"); } });
  };
  await act(places)();
  await act(async () => {
    const ways = (await auth<{ providerId: string }[]>("list-accounts")).map((a) => a.providerId), has = ways.includes("credential");
const list = [ways.includes("google") && "Google", has && "your email and password", "a code sent to your email"].filter(Boolean).join(", ").replace(/, ([^,]*)$/, " or $1");
    $("#ways").textContent = `You can use ${list}.`;
    if (!has) $("#password").textContent = "Add a password";
  })();
}
