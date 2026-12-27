/** What every page needs: the phone menu, and who is signed in. */
export interface Me { name: string; email: string; role: "owner" | "editor" | "reader" }
export const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
export const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

const burger = document.querySelector<HTMLButtonElement>(".burger");
if (burger) {
  const toggle = (open: boolean) => { document.body.classList.toggle("menu-open", open); burger.setAttribute("aria-expanded", String(open)); };
  burger.onclick = () => toggle(!document.body.classList.contains("menu-open"));
  $("#menu").addEventListener("click", (e) => { if ((e.target as Element).closest("a")) toggle(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") toggle(false); });
}

export const me: Promise<Me | null> = fetch("/api/me").then((r) => (r.ok ? r.json() : { me: null })).then((d) => d.me as Me | null).catch(() => null);
void me.then((m) => {
  const link = document.querySelector<HTMLAnchorElement>("[data-me]");
  if (!m || !link) return;
  link.textContent = "Account";
  link.href = "/account";
  if (m.role !== "reader") link.before(Object.assign(document.createElement("a"), { href: "/admin", textContent: "Admin" }));
});
