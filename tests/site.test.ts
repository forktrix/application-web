/** Checks accounts and the docs editor on a real, empty copy of the site:  npm test */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { start, Visitor, wait, OWNER, type Site } from "./start.ts";

let site: Site, n = 0;
const visitor = () => new Visitor(site, `10.0.0.${++n}`);
const password = () => `${crypto.randomUUID()}`;
before(async () => { site = await start(); }, { timeout: 60_000 });
after(() => site?.stop());

test("public pages, and nothing else, are public", async () => {
  const v = visitor();
  for (const p of ["/", "/sign-in", "/account", "/privacy", "/terms", "/docs/", "/docs/drive", "/docs/changelog", "/docs/search.js", "/docs/latest.json", "/docs/assets/docs.css", "/docs/assets/logo.svg", "/docs/assets/img/drive-light.webp", "/poster.webp", "/social.jpg"]) assert.equal((await v.ask(p)).status, 200, p);
  for (const p of ["/nope", "/docs/nope", "/docs/..%2f..%2fpackage.json", "/admin", "/admin/", "/admin.html", "/.dev.vars", "/server/index.ts", "/wrangler.jsonc", "/docs/assets/img/nope-light.webp"]) assert.notEqual((await v.ask(p)).status, 200, p);
  for (const a of ["state", "doc?kind=pages&name=drive", "people", "full?kind=pages&name=drive"]) assert.equal((await v.ask(`/api/admin/${a}`)).status, 401, a);
  const home = await v.ask("/docs/");
  assert.match(home.headers.get("content-security-policy")!, /script-src 'self' 'sha256/);
  assert.equal((await v.ask("/api/me")).data.me, null);
});

test("create an account, sign out, sign in with the password", async () => {
  const v = visitor(), email = "asha@example.com", secret = password();
  const otp = await v.code(email), letter = site.letters.at(-1)!;
  assert.equal(letter.from, "<no-reply@example.com>");
  assert.match(letter.subject, /^\d{6} is your Forktrix/);
  assert.doesNotMatch(letter.raw, /[^\x00-\x7f]/);
  assert.ok(letter.raw.split("\r\n").every((l) => l.length < 990));
  assert.equal((await v.ask("/api/password", { password: secret })).status, 401, "not before the code");
  assert.equal((await v.ask("/api/auth/sign-in/email-otp", { email, otp, name: "Asha", role: "editor", emailVerified: true })).status, 400, "nobody picks their own role");
  const r = await v.ask("/api/auth/sign-in/email-otp", { email, otp: await v.code(email), name: "Asha" });
  assert.equal(r.status, 200, r.text);
  assert.match(r.headers.getSetCookie().join(), /HttpOnly/i);
  assert.equal((await v.ask("/api/password", { password: "short" })).status, 400);
  assert.equal((await v.ask("/api/password", { password: secret }, { Origin: "https://example.org" })).status, 403);
  assert.equal((await v.ask("/api/password", { password: secret })).status, 200);
  assert.equal((await v.ask("/api/password", { password: password() })).status, 400, "an existing password is not replaced");
  assert.deepEqual((await v.ask("/api/me")).data.me, { name: "Asha", email, role: "reader" });
  assert.equal((await v.ask("/api/auth/update-user", { role: "editor" })).status, 400);
  assert.equal((await v.ask("/api/auth/sign-out", {})).status, 200);
  assert.equal((await v.ask("/api/me")).data.me, null);
  assert.equal((await v.ask("/api/auth/sign-in/email", { email, password: password() })).status, 401);
  assert.equal((await v.ask("/api/auth/sign-in/email", { email, password: secret })).status, 200);
  assert.equal((await v.ask("/api/admin/state")).status, 403);
  assert.equal((await v.ask("/admin")).status, 404);
  const [row] = site.sql("SELECT password FROM account WHERE password IS NOT NULL LIMIT 1");
  assert.ok(row.password && !row.password.includes(secret));
});

test("nobody can wait on somebody else's address with a password", async () => {
  const r = await visitor().ask("/api/auth/sign-up/email", { name: "X", email: "victim@example.com", password: password() });
  assert.notEqual(r.status, 200);
  assert.equal(site.sql("SELECT count(*) AS n FROM user WHERE email = 'victim@example.com'")[0].n, 0);
});

test("codes: wrong, used, replaced, and too many tries", async () => {
  const v = visitor(), email = "codes@example.com", use = (otp: string) => v.ask("/api/auth/sign-in/email-otp", { email, otp }), otherThan = (c: string) => (c === "000000" ? "000001" : "000000");
  const first = await v.code(email), second = await v.code(email);
  if (first !== second) assert.equal((await use(first)).data.code, "INVALID_OTP", "an older code stops working");
  assert.equal((await use(second)).status, 200);
  assert.notEqual((await use(second)).status, 200, "a code works once");
  const third = await v.code(email);
  for (let i = 0; i < 5; i++) assert.notEqual((await use(otherThan(third))).status, 200);
  assert.notEqual((await use(third)).status, 200, "locked after five wrong tries");
  assert.equal(site.sql(`SELECT count(*) AS n FROM verification WHERE value LIKE '%${third}%'`)[0].n, 0, "codes are not stored as they are");
});

test("choosing a new password signs every other browser out", async () => {
  const email = "reset@example.com", a = await visitor().signIn(email), old = password(), fresh = password();
  await a.ask("/api/password", { password: old });
  const b = visitor(), otp = await b.code(email, "request-password-reset");
  assert.equal((await b.ask("/api/auth/email-otp/reset-password", { email, otp, password: fresh })).status, 200);
  assert.equal((await a.ask("/api/me")).data.me, null);
  assert.equal((await b.ask("/api/auth/sign-in/email", { email, password: old })).status, 401);
  assert.equal((await b.ask("/api/auth/sign-in/email", { email, password: fresh })).status, 200);
  const before = site.letters.length, none = await visitor().ask("/api/auth/email-otp/request-password-reset", { email: "nobody@example.com" });
  assert.equal(none.status, 200, "the answer does not show whether an account exists");
  await wait(500);
  assert.equal(site.letters.length, before);
});

test("an inbox cannot be flooded, and a password cannot be guessed at speed", async () => {
  const email = "flood@example.com", sent = () => site.letters.filter((l) => l.to === email).length;
  for (let i = 0; i < 9; i++) await visitor().ask("/api/auth/email-otp/send-verification-otp", { email, type: "sign-in" });
  await wait(900);
  assert.equal(sent(), 6);
  const v = visitor(), seen = [];
  for (let i = 0; i < 10; i++) seen.push((await v.ask("/api/auth/sign-in/email", { email, password: password() })).status);
  assert.deepEqual([...new Set(seen)], [401, 429]);
});

test("Google starts at Google and comes back only to this site", async () => {
  const v = visitor(), r = await v.ask("/api/auth/sign-in/social", { provider: "google", callbackURL: "/account" }), url = new URL(r.data.url);
  assert.equal(url.host, "accounts.google.com");
  assert.equal(url.searchParams.get("redirect_uri"), `${site.at}/api/auth/callback/google`);
  assert.ok(url.searchParams.get("state") && url.searchParams.get("code_challenge"));
  assert.equal((await v.ask("/api/auth/sign-in/social", { provider: "google", callbackURL: "https://example.org/" })).status, 403);
});

test("deleting an account removes it", async () => {
  const email = "leaving@example.com", v = await visitor().signIn(email);
  assert.equal((await v.ask("/api/auth/delete-user", {})).status, 200);
  assert.equal((await v.ask("/api/me")).data.me, null);
  assert.deepEqual(site.sql(`SELECT (SELECT count(*) FROM user WHERE email = '${email}') + (SELECT count(*) FROM session WHERE userId NOT IN (SELECT id FROM user)) + (SELECT count(*) FROM account WHERE userId NOT IN (SELECT id FROM user)) AS n`), [{ n: 0 }]);
});

// ---- Writing ----

const admin = (v: Visitor) => {
  const post = async (action: string, body: object, status = 200) => { const r = await v.ask(`/api/admin/${action}`, body); assert.equal(r.status, status, `${action}: ${r.text}`); return r.data; };
  const doc = async (kind: string, name: string) => (await v.ask(`/api/admin/doc?kind=${kind}&name=${name}`)).data;
  const write = async (kind: string, name: string, body: string, meta = {}) => { const d = await doc(kind, name); return post("save", { kind, name, meta: { ...d.meta, ...meta }, body, rev: d.rev }); };
  const page = async (p: string) => (await v.ask(p)).text;
  return { post, doc, write, page, v };
};

test("the owner chooses editors; editors write but do not manage people", async () => {
  const owner = await visitor().signIn(OWNER), helper = await visitor().signIn("helper@example.com");
  assert.equal((await owner.ask("/api/me")).data.me.role, "owner");
  const page = await owner.ask("/admin");
  assert.equal(page.status, 200);
  assert.equal((await helper.ask("/api/admin/state")).status, 403);
  const { people } = (await owner.ask("/api/admin/people?find=helper")).data;
  assert.equal(people.length, 1);
  await admin(owner).post("editor", { id: people[0].id, editor: true });
  assert.equal((await helper.ask("/api/admin/state")).data.me.role, "editor");
  assert.equal((await helper.ask("/api/admin/people")).status, 403);
  assert.equal((await helper.ask("/api/admin/editor", { id: people[0].id, editor: true })).status, 403);
  await admin(owner).post("editor", { id: people[0].id, editor: false });
  assert.equal((await helper.ask("/api/admin/state")).status, 403, "takes effect at once");
  for (const h of [{ Origin: "https://example.org" }, { "Content-Type": "text/plain" }] as Record<string, string>[]) assert.equal((await owner.ask("/api/admin/create", { kind: "pages", title: "x" }, h)).status, 403);
});

test("an update: draft, publish, newest first, front page, offline", async () => {
  const { post, write, page, v } = admin(await visitor().signIn(OWNER)), kind = "updates";
  const { name } = await post("create", { kind, title: "Faster & better: Drive" }), both = { kind, name };
  assert.equal(name, "faster-better-drive");
  await post("publish", both, 422);
  await write(kind, name, "Uploads are **twice** as fast.", { kind: "Improved" });
  assert.ok(!(await page("/docs/changelog")).includes("Faster"));
  assert.ok((await page(`/api/admin/full?kind=${kind}&name=${name}`)).includes("Faster"));
  await post("publish", both);
  const log = await page("/docs/changelog");
  assert.ok(log.indexOf("Faster &amp; better") > 0 && log.indexOf("Faster &amp; better") < log.indexOf('id="domains"'));
  assert.ok((await page("/docs/latest.json")).includes("Faster"));
  assert.ok((await page("/docs/search.js")).includes(name));
  await post("offline", both);
  assert.ok(!(await page("/docs/changelog")).includes("Faster"));
  await post("discard", both);
  assert.equal((await v.ask(`/api/admin/doc?kind=${kind}&name=${name}`)).status, 422);
});

test("an article: its place in the menu, links to it, and earlier versions", async () => {
  const { post, doc, write, page, v } = admin(await visitor().signIn(OWNER)), kind = "pages";
  const { name } = await post("create", { kind, title: "Back up files" }), both = { kind, name }, drive = { kind, name: "drive" };
  await write(kind, name, "## One\n\nText", { description: "How to.", place: "Use the dashboard|drive" });
  await post("publish", both);
  const menu = async () => (await v.ask("/api/admin/state")).data.groups.flatMap((g: any) => g.pages.map((p: any) => p.name)), order = await menu();
  assert.equal(order[order.indexOf("drive") + 1], name);
  assert.ok((await page("/docs/drive")).includes(">Back up files</a>"));
  const { body } = await doc(kind, "drive");
  await write(kind, "drive", `${body}\n\n[See](back-up-files.html)`);
  await post("publish", drive);
  assert.match((await post("offline", both, 422)).error, /Drive/);
  const [old] = (await doc(kind, "drive")).history;
  assert.equal(old.by, OWNER);
  assert.equal((await v.ask(`/api/admin/earlier?kind=${kind}&name=drive&id=${old.id}`)).data.body, body);
  await write(kind, "drive", body);
  await post("publish", drive);
  await post("offline", both);
  assert.equal((await v.ask(`/docs/${name}`)).status, 404);
  await post("publish", both);
  assert.deepEqual(await menu(), order, "comes back to the same place");
});

test("a mistake is explained and changes nothing", async () => {
  const { post, doc, write, page } = admin(await visitor().signIn(OWNER)), it = { kind: "pages", name: "domains" }, before = await page("/docs/domains");
  for (const [text, word] of [["[x](nowhere.html)", "nowhere.html"], ["![x](no-such-picture)", "no-such-picture"], ["[x](javascript:alert)", ""], [":::note\nx", ""]]) {
    await write("pages", "domains", text!);
    assert.ok((await post("publish", it, 422)).error.includes(word));
  }
  assert.equal(await page("/docs/domains"), before);
  const d = await doc("pages", "update");
  await write("pages", "update", "first");
  await post("save", { kind: "pages", name: "update", meta: d.meta, body: "second", rev: d.rev }, 409);
  await write("pages", "update", "<script>alert(1)</script>");
  assert.ok((await post("preview", { kind: "pages", name: "update", meta: d.meta, body: "<script>alert(1)</script>" })).html.includes("&lt;script&gt;"));
  for (const n of ["../../etc/passwd", "", "constructor"]) await post("publish", { kind: "pages", name: n }, 422);
  await post("publish", { kind: "constructor", name: "drive" }, 422);
});

test("pictures", async () => {
  const { post, v } = admin(await visitor().signIn(OWNER));
  const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
  const { name } = await post("picture", { name: "Tiny dot", files: { light: png } });
  const r = await v.ask(`/docs/assets/img/${name}-light.png`);
  assert.deepEqual([r.status, r.headers.get("content-type")], [200, "image/png"]);
  await post("picture", { name: "bad", files: { light: btoa("<svg onload=alert(1)>") } }, 422);
});
