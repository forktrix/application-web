export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  /** The site's own address, such as https://forktrix.com */
  SITE_URL: string;
  /** Signs sessions. Create one with: openssl rand -base64 32 */
  BETTER_AUTH_SECRET: string;
  /** Email addresses that own the site, separated by commas. Only they can manage editors. */
  OWNER_EMAILS?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  /** The mailbox that sends sign-in codes. */
  SMTP_HOST?: string;
  SMTP_PORT?: string;
  SMTP_USER?: string;
  SMTP_PASSWORD?: string;
  /** "yes" only on a developer's computer: codes are printed in the terminal when no mailbox is set. */
  DEV?: string;
}
