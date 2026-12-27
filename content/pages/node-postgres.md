title: Deploy a Node.js API with PostgreSQL
nav: Node.js API with PostgreSQL
description: Set up a database on the PC, then deploy an Express and Prisma API that uses it. The steps were tested on Fedora 42.

Forktrix does not manage databases yet, so you install PostgreSQL yourself. If you would rather not, a hosted database such as Neon or Supabase works too: skip to [Deploy the API](#deploy-the-api) and use the address they give you.

## Set up PostgreSQL

:::steps
### Install and start it

```On the PC (Fedora)
sudo dnf install postgresql-server
sudo postgresql-setup --initdb
sudo systemctl enable --now postgresql
```

### Allow password sign-in

Fedora's default rules refuse passwords, even from the PC itself. This changes the two rules for local connections.

```On the PC (Fedora)
sudo sed -i -E 's/^(host\s+all\s+all\s+(127\.0\.0\.1\/32|::1\/128)\s+)ident/\1scram-sha-256/' /var/lib/pgsql/data/pg_hba.conf
sudo systemctl reload postgresql
```

Without this step, the app fails with *Ident authentication failed*.

### Create a user and a database

Choose a password when asked. Letters and numbers only are easiest, because it becomes part of an address.

```On the PC
sudo -u postgres createuser --pwprompt shop
sudo -u postgres createdb --owner=shop shop
```
:::

## Deploy the API {#deploy-the-api}

Choose [[New → Web Service]] and enter your repository. These settings suit an Express app that uses Prisma:

| Field | Value |
| --- | --- |
| Runtime | Node.js 24 |
| Build command | `npm install --include=dev && npx prisma generate && npx prisma migrate deploy` |
| Start command | `npm start` |
| Health check path | `/health`, or leave empty if the app has no such page |

Then add two environment variables, with your own password in place of `PASSWORD`:

```Paste .env
DATABASE_URL=postgresql://shop:PASSWORD@127.0.0.1:5432/shop
NODE_ENV=production
```

Choose **Create and deploy**. The build log ends with the migrations being applied, and the app goes live once `/health` answers.

## Why the build command is written this way

- `--include=dev` is needed because `prisma` is usually a development dependency, and npm skips those when `NODE_ENV` is `production`.
- `prisma migrate deploy` creates and updates the tables. It needs `DATABASE_URL`, which is available during builds.
- If a migration fails, the build fails, and the version that was live stays live.

:::warning
**A rollback does not undo migrations.** It brings back the earlier code, but the database keeps its new structure.
:::
