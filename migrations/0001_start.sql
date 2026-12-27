-- Accounts. Made by scripts/schema.ts.
create table "user" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" integer not null, "image" text, "createdAt" date not null, "updatedAt" date not null, "role" text);

create table "session" ("id" text not null primary key, "expiresAt" date not null, "token" text not null unique, "createdAt" date not null, "updatedAt" date not null, "ipAddress" text, "userAgent" text, "userId" text not null references "user" ("id") on delete cascade);

create table "account" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references "user" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" date, "refreshTokenExpiresAt" date, "scope" text, "password" text, "createdAt" date not null, "updatedAt" date not null);

create table "verification" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" date not null, "createdAt" date not null, "updatedAt" date not null);

create table "rateLimit" ("id" text not null primary key, "key" text not null unique, "count" integer not null, "lastRequest" bigint not null);

create index "session_userId_idx" on "session" ("userId");

create index "account_userId_idx" on "account" ("userId");

create index "verification_identifier_idx" on "verification" ("identifier");

-- When a code was sent to whom, for one hour, to limit how many go out.
create table mail_log (email text not null, at integer not null);
create index mail_log_email on mail_log (email, at);

-- The docs. "live" is on the site; "draft" is work in progress.
create table docs (
  kind text not null check (kind in ('pages', 'updates')),
  name text not null,
  status text not null check (status in ('live', 'draft')),
  ext text not null default 'md',
  text text not null,
  primary key (kind, name, status)
);
-- Every version that was replaced, and who replaced it.
create table history (
  id integer primary key autoincrement,
  kind text not null, name text not null, ext text not null, text text not null,
  at text not null, by text not null
);
create index history_name on history (kind, name, id);
-- What the site was last given from content/, to tell an online edit from an old copy.
create table seeds (kind text not null, name text not null, hash text not null, primary key (kind, name));
create table settings (key text primary key, value text not null);
-- Finished pages, made when something is published.
create table rendered (name text primary key, body text not null);
create table pictures (
  name text not null, theme text not null check (theme in ('light', 'dark')),
  file text not null unique, w integer not null, h integer not null, data blob not null, by text not null,
  primary key (name, theme)
);
