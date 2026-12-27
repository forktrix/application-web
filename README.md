# forktrix.com

The whole Forktrix website: the front page, the documentation, accounts and the admin.

It runs as one Cloudflare Worker with a D1 database. There is no server to look after.

## Run it on your computer

You need Node.js 24 or newer.

```
npm install
npm run dev
```

Then open http://127.0.0.1:4810. The first time, create a file called `.dev.vars` in this folder:

```
SITE_URL="http://127.0.0.1:4810"
BETTER_AUTH_SECRET="paste the output of: openssl rand -base64 32"
DEV="yes"
OWNER_EMAILS="you@example.com"
```

On your own computer no email is sent. Sign-in codes are printed in the terminal where the site is running.

This file is private. Git ignores it.

## Write articles and updates

1. Create an account with an address listed in `OWNER_EMAILS`.
2. Open `/admin`. Everyone else sees "page not found" there.
3. Choose **New update** or **New page**, write, and press **Publish**.

Text is saved as a draft while you type. Publishing checks every link and picture first. If something is wrong, the site stays as it was and you are told what to fix.

Owners can also open **People** and make someone an editor. Editors can change and publish every article, but cannot manage people.

The articles that come with the site are in `content/`. They fill an empty database. After that, a changed file in `content/` replaces an article only if nobody has edited that article online.

## Put it on the internet

Do these steps yourself, because they use your accounts and keys. Never paste a key into a chat or a file that Git keeps.

1. **Cloudflare.** Run `npx wrangler login`. Then run `npx wrangler d1 create forktrix` and copy the `database_id` it prints into `wrangler.jsonc`.
2. **Plan.** Checking a password uses more processor time than the free Workers plan allows, so expect to need Workers Paid. It starts at $5 a month.
3. **Email.** Create `no-reply@forktrix.com` in Titan, and add the MX, SPF and DKIM records that Titan shows to the domain's DNS in Cloudflare. Without them, codes land in spam or do not arrive.
4. **Google.** In Google Cloud, create an OAuth client of the type "Web application" with this redirect address: `https://forktrix.com/api/auth/callback/google`. Skip this step to leave the Google button out.
5. **Keys.** Run `npx wrangler secret put NAME` for each name below. It asks for the value and hides it.

   | Name | Value |
   | --- | --- |
   | `BETTER_AUTH_SECRET` | A new one from `openssl rand -base64 32`, not the one in `.dev.vars` |
   | `OWNER_EMAILS` | Your address. Separate several with commas |
   | `SMTP_HOST` | `smtp.titan.email` |
   | `SMTP_USER` | `no-reply@forktrix.com` |
   | `SMTP_PASSWORD` | The password of that mailbox |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | From step 4 |

   Never set `DEV` there. It prints sign-in codes in the log.
6. **Domain.** Remove the comment marks around `routes` in `wrangler.jsonc`. This replaces whatever forktrix.com shows today.
7. Run `npm run deploy`.

Then create your account on the live site and open `/admin`.

## Check a change

```
npm run check    types
npm test         accounts, email, permissions and publishing, on an empty copy of the site
```

## Where things are

| Folder | What is in it |
| --- | --- |
| `web/` | The front page, sign-in, account and admin pages. `web/src/scene.ts` is the 3D server |
| `server/` | The Worker. `auth.ts` accounts, `mail.ts` email, `docs/` the documentation |
| `content/` | The articles that come with the site, and their order in the menu |
| `public/` | Pictures, fonts and the 3D circuit board |
| `migrations/` | The database tables |
| `tests/` | Automated tests |

## Limits to know about

- Sign-in by SMS is not built.
- Uploaded pictures are stored in the database, up to 1.5 MB each.
- An address gets at most six emails an hour.

## Licence and credits

Apache License 2.0. See `LICENSE`.

The circuit board is "Circuit Board" by Benny Weimer, from Poly Haven, released under CC0. The fonts are Archivo, Inter and Geist Mono, under the SIL Open Font License.

## The film of the front page

The 3D scene takes a while to download on a first visit. Until it is ready, `web/src/film.ts` plays small pictures of it that follow the scrolling (`public/story-wide.bin` and `public/story-tall.bin`). Browsers without 3D keep the film. After a change to `web/src/scene.ts`, make them again. This also renews the still pictures and `social.jpg`, the picture for shared links:

```
npm run build && npm run film && npm run build
```
