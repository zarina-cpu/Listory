// Sends the Google OAuth client from .env to Neon Auth. Never prints the secret.
import { spawnSync } from "node:child_process";

process.loadEnvFile(".env");
const id = process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
const secret = process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";

function fail(message) {
  console.error(message);
  process.exit(1);
}
// The strict formats also make the values safe to pass through the shell
if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(id)) fail("Впишите в .env GOOGLE_CLIENT_ID, он заканчивается на .apps.googleusercontent.com");
if (!/^[\w-]{16,}$/.test(secret)) fail("Впишите в .env GOOGLE_CLIENT_SECRET из Google Console");

const command = `neon neon-auth oauth-provider update --provider-id google --oauth-client-id ${id} --oauth-client-secret ${secret}`;
const result = spawnSync(command, { shell: true, encoding: "utf8" });
if (result.status !== 0) fail(`Neon не принял ключ: ${`${result.stderr}${result.stdout}`.replaceAll(secret, "***")}`);
console.log("Готово: вход через Google использует ваш ключ.");
