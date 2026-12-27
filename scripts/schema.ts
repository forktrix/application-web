/** Prints the tables the sign-in library needs. Run after updating it:  node scripts/schema.ts */
import { DatabaseSync } from "node:sqlite";
import { getMigrations } from "better-auth/db/migration";
import { emailOTP } from "better-auth/plugins";

const { compileMigrations } = await getMigrations({
  database: new DatabaseSync(":memory:"),
  rateLimit: { storage: "database" },
  user: { additionalFields: { role: { type: "string", required: false, input: false } } },
  plugins: [emailOTP({ async sendVerificationOTP() {} })],
});
console.log(await compileMigrations());
