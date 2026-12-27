import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [
  { ignores: [".next/**", "next-env.d.ts", "public/sw.js", "drizzle/**"] },
  ...next,
  ...ts,
  {
    // Signing in and out reloads the page on purpose: that drops everything held in memory.
    rules: { "@next/next/no-location-assign-relative-destination": "off" },
  },
];
export default config;
