// Copies the variables the site needs from .env to the Vercel project (Production, stored as secrets)
// and lets Neon Auth redirect back to the site. Never prints a value. `--check` only checks .env.
import { spawnSync } from "node:child_process";

const SITE = "https://listory-sooty.vercel.app";
const NAMES = [
  "DATABASE_URL", "NEON_AUTH_BASE_URL", "NEON_AUTH_COOKIE_SECRET", "SECRETS_KEY",
  "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "AWS_ENDPOINT_URL_S3", "AWS_REGION",
];

process.loadEnvFile(".env");
const missing = NAMES.filter((n) => !process.env[n]?.trim());
if (missing.length) {
  console.error(`В .env не заполнено: ${missing.join(", ")}`);
  process.exit(1);
}
if (process.argv.includes("--check")) {
  console.log(`В .env есть всё нужное: ${NAMES.length} переменных.`);
  process.exit(0);
}

function run(command, input) {
  const r = spawnSync(command, { shell: true, encoding: "utf8", input });
  return { ok: r.status === 0, output: `${r.stdout ?? ""}${r.stderr ?? ""}` };
}

for (const name of NAMES) {
  const value = process.env[name].trim();
  const { ok, output } = run(`vercel env add ${name} --environment production --sensitive --force --yes`, value);
  if (!ok) {
    console.error(`Vercel не принял ${name}: ${output.replaceAll(value, "***")}`);
    process.exit(1);
  }
  console.log(`${name}: передано`);
}

const domain = run(`neon neon-auth domain add ${SITE}`);
if (!domain.ok && !/already|exist/i.test(domain.output)) {
  console.error(`Neon не добавил адрес сайта: ${domain.output}`);
  process.exit(1);
}
console.log(`Готово: переменные на Vercel, вход разрешён для ${SITE}`);
