/**
 * The server behind forktrix.com.
 *
 *     /              the website: plain files, made by "npm run build"
 *     /docs/…        articles, from the database
 *     /api/auth/…    accounts (auth.ts)
 *     /api/admin/…   writing the docs; editors and owners only
 *     /admin         the admin page; other people see "not found"
 */
import { APIError } from "better-auth/api";
import { createAuth, person, type Person } from "./auth.ts";
import { Conflict, Store, type Edit } from "./docs/store.ts";
import { DocError } from "./docs/md.ts";
import type { Env } from "./env.ts";
import { mailReady } from "./mail.ts";
import { people, setEditor } from "./people.ts";

// The one inline script: it picks light or dark before the page is drawn.
const THEME_SCRIPT = "'sha256-+8PaL3tQ1aMSM5jAMShvN1E4n7wkQx9r1lhu+mv4coE='";
const CSP = `default-src 'self'; script-src 'self' ${THEME_SCRIPT}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.googleusercontent.com; connect-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'`;
const MAX_BODY = 5 << 20;

function reply(body: BodyInit | null, type: string, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": type, "Content-Security-Policy": CSP, "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin",
      "Strict-Transport-Security": "max-age=31536000", "Cache-Control": "no-store", ...extra,
    },
  });
}
const json = (data: unknown, status = 200) => reply(JSON.stringify(data), "application/json; charset=utf-8", status);
const HTML = "text/html; charset=utf-8";

async function notFound(req: Request, env: Env): Promise<Response> {
  const page = await env.ASSETS.fetch(new URL("/404", req.url));
  return reply(page.body, HTML, 404);
}

async function docs(req: Request, env: Env, path: string): Promise<Response> {
  if (path === "/docs") return Response.redirect(new URL("/docs/", req.url).href, 301);
  const name = path.slice(6), store = new Store(env);
  const picture = /^assets\/img\/([a-z0-9-]+\.(webp|png))$/.exec(name);
  if (picture) {
    // Pictures that came with the site are files; pictures uploaded in the admin are in the database.
    const file = await env.ASSETS.fetch(req);
    if (file.ok || file.status === 304) return file;
    const data = await store.pictureFile(picture[1]!);
    return data ? reply(data as BufferSource, `image/${picture[2]}`, 200, { "Cache-Control": "public, max-age=86400" }) : notFound(req, env);
  }
  if (name === "index" || name.endsWith(".html")) return Response.redirect(new URL(`/docs/${name.replace(/\.html$/, "").replace(/^index$/, "")}`, req.url).href, 301);
  if (name && !/^[a-z0-9-]+$/.test(name) && name !== "search.js" && name !== "latest.json") return notFound(req, env);
  const body = await store.page(name || "index");
  if (body === null) return notFound(req, env);
  if (name === "latest.json") return reply(body, "application/json; charset=utf-8", 200, { "Cache-Control": "public, max-age=60" });
  return name === "search.js" ? reply(body, "text/javascript; charset=utf-8", 200, { "Cache-Control": "public, max-age=31536000, immutable" }) : reply(body, HTML, 200, { "Cache-Control": "public, max-age=0, must-revalidate" });
}

/** Another website must not be able to act through a signed-in browser. */
const fromHere = (req: Request, env: Env) => req.headers.get("Origin") === new URL(env.SITE_URL).origin && req.headers.get("Content-Type") === "application/json";

async function admin(req: Request, env: Env, url: URL, me: Person): Promise<Response> {
  const store = new Store(env, me.email), action = url.pathname.slice("/api/admin/".length), q = url.searchParams, ownerOnly = action === "people" || action === "editor";
  if (ownerOnly && me.role !== "owner") return json({ error: "Only the owner can do that." }, 403);
  if (req.method === "GET") {
    if (action === "state") return json({ ...(await store.state()), me: { email: me.email, role: me.role } });
    if (action === "doc") return json(await store.get(q.get("kind"), q.get("name") ?? ""));
    if (action === "earlier") return json(await store.earlier(q.get("kind"), q.get("name") ?? "", q.get("id") ?? ""));
    if (action === "people") return json(await people(env, q.get("find") ?? ""));
    if (action === "full") return reply(await store.full(q.get("kind"), q.get("name") ?? ""), HTML);
    return json({ error: "Not found." }, 404);
  }
  if (req.method !== "POST") return json({ error: "Not allowed." }, 405);
  if (!fromHere(req, env)) return json({ error: "Not allowed." }, 403);
  const text = await req.text();
  if (text.length > MAX_BODY) return json({ error: "That picture is too large." }, 413);
  let d: any;
  try {
    d = JSON.parse(text);
  } catch {
    d = null;
  }
  if (!d || typeof d !== "object") return json({ error: "The page sent an incomplete request. Reload it." }, 400);
  switch (action) {
    case "create": return json(await store.create(d.kind, String(d.title ?? "")));
    case "save": return json(await store.save(d as Edit));
    case "preview": return json(await store.preview(d as Edit));
    case "publish": return json(await store.publish(d.kind, d.name));
    case "discard": return json(await store.discard(d.kind, d.name));
    case "offline": return json(await store.offline(d.kind, d.name));
    case "picture": return json(await store.picture(String(d.name ?? ""), d.files ?? {}));
    case "editor": return json(await setEditor(env, String(d.id ?? ""), d.editor === true));
  }
  return json({ error: "Not found." }, 404);
}

export default {
  async fetch(req, env, ctx): Promise<Response> {
    const url = new URL(req.url), path = url.pathname;
    try {
      if (path === "/docs" || path.startsWith("/docs/")) return req.method === "GET" || req.method === "HEAD" ? await docs(req, env, path) : json({ error: "Not allowed." }, 405);
      const auth = createAuth(env, (p) => ctx.waitUntil(p));
      if (path.startsWith("/api/auth/")) return await auth.handler(req);
      if (path === "/api/options") return json({ google: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET), mail: mailReady(env) || env.DEV === "yes" });
      if (path === "/api/password") {
        // Adds a password to an account that has none. Changing one takes a code from the email.
        if (req.method !== "POST" || !fromHere(req, env)) return json({ error: "Not allowed." }, 403);
        const { password } = await req.json<{ password?: unknown }>().catch(() => ({ password: "" }));
        try {
          await auth.api.setPassword({ body: { newPassword: String(password ?? "") }, headers: req.headers });
          return json({});
        } catch (e) {
          if (e instanceof APIError) return json({ code: e.body?.code }, e.statusCode);
          throw e;
        }
      }
      const wantsAdmin = path.startsWith("/admin"), wantsApi = path.startsWith("/api/admin/");
      if (path === "/api/me" || wantsAdmin || wantsApi) {
        const me = await person(auth, env, req.headers);
        if (path === "/api/me") return json({ me: me && { name: me.name, email: me.email, role: me.role } });
        if (!me || me.role === "reader") return wantsApi ? json({ error: me ? "Your account cannot edit the site." : "You are signed out. Sign in again in another tab, then come back." }, me ? 403 : 401) : await notFound(req, env);
        if (wantsApi) return await admin(req, env, url, me);
        if (path !== "/admin") return path === "/admin/" ? Response.redirect(`${url.origin}/admin`, 301) : await notFound(req, env);
        return reply((await env.ASSETS.fetch(new URL("/admin", url))).body, HTML);
      }
      if (path.startsWith("/api/")) return json({ error: "Not found." }, 404);
      return await notFound(req, env);
    } catch (e) {
      if (e instanceof DocError) return json({ error: e.message }, e instanceof Conflict ? 409 : 422);
      console.error(e);
      return path.startsWith("/api/") ? json({ error: "Something went wrong on the server. Try again in a minute." }, 500) : reply("Something went wrong. Try again in a minute.", "text/plain", 500);
    }
  },
} satisfies ExportedHandler<Env>;
