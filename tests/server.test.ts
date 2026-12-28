import { randomBytes } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { sniffImage } from "@/lib/server/images";
import { decryptSecret, encryptSecret } from "@/lib/server/secrets";
import { getTemplate, statusOf, TEMPLATES } from "@/lib/templates";
import { dataSchema, normalizeUrl, noteBody } from "@/lib/validation";

describe("secrets", () => {
  beforeAll(() => {
    process.env.SECRETS_KEY = randomBytes(32).toString("base64");
  });
  it("round-trips, hides the text and never repeats a ciphertext", () => {
    const a = encryptSecret("пароль-123", "u:1");
    expect(a).not.toContain("пароль");
    expect(a).not.toBe(encryptSecret("пароль-123", "u:1"));
    expect(decryptSecret(a, "u:1")).toBe("пароль-123");
  });
  it("fails for another entry, a changed ciphertext or another key", () => {
    const a = encryptSecret("x", "u:1");
    expect(() => decryptSecret(a, "u:2")).toThrow();
    const raw = Buffer.from(a.slice(3), "base64");
    raw[raw.length - 1] ^= 1;
    expect(() => decryptSecret(`v1.${raw.toString("base64")}`, "u:1")).toThrow();
    process.env.SECRETS_KEY = randomBytes(32).toString("base64");
    expect(() => decryptSecret(a, "u:1")).toThrow();
  });
});

describe("templates", () => {
  it("have unique ids", () => {
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length);
  });
  it("accept empty data and drop unknown keys and the password", () => {
    for (const t of TEMPLATES) expect(dataSchema(t).parse({})).toEqual({});
    expect(dataSchema(getTemplate("passwords")).parse({ login: "a", secret: "leak", x: 1 })).toEqual({ login: "a" });
    expect(dataSchema(getTemplate("todo")).parse({ due: "", priority: "" })).toEqual({});
  });
  it("keep a status only where the list has one", () => {
    expect(dataSchema(getTemplate("movies")).parse({ status: "active" })).toEqual({ status: "active" });
    expect(dataSchema(getTemplate("shopping")).parse({ status: "active" })).toEqual({});
    expect(dataSchema(getTemplate("places")).safeParse({ status: "active" }).success).toBe(false);
    for (const t of TEMPLATES) expect(!!t.statuses && !!t.doneLabel).toBe(false);
    expect([statusOf({}), statusOf({ status: "x" }), statusOf({ status: "done" })]).toEqual(["planned", "planned", "done"]);
  });
  it("check vaccinations: a name is required, dates are optional and real", () => {
    const pets = dataSchema(getTemplate("pets"));
    const ok = { year: 2021, vaccines: [{ name: "От бешенства", date: "2026-03-01", next: "2027-03-01" }, { name: "Комплексная" }] };
    expect(pets.parse({ ...ok, vaccines: [...ok.vaccines] })).toEqual(ok);
    for (const bad of [{ name: " " }, { date: "2026-03-01" }, { name: "x", next: "2026-02-30" }]) expect(pets.safeParse({ vaccines: [bad] }).success).toBe(false);
  });
  it("reject bad values", () => {
    expect(dataSchema(getTemplate("movies")).safeParse({ rating: 6 }).success).toBe(false);
    expect(dataSchema(getTemplate("todo")).safeParse({ due: "2026-02-30" }).success).toBe(false);
    expect(dataSchema(getTemplate("colors")).safeParse({ palette: ["red"] }).success).toBe(false);
  });
});

it("a note needs text", () => {
  expect(noteBody.parse({ text: " а\nб " })).toEqual({ text: "а\nб" });
  for (const text of ["", "  \n", undefined]) expect(noteBody.safeParse({ text }).success).toBe(false);
});

it("normalizeUrl adds https and refuses other schemes", () => {
  expect(normalizeUrl("example.com")).toBe("https://example.com/");
  expect(normalizeUrl("localhost:3000/a")).toBe("https://localhost:3000/a");
  expect(normalizeUrl("http://a.ru/b")).toBe("http://a.ru/b");
  for (const bad of ["javascript:alert(1)", "data:text/html,x", "not a url"]) expect(normalizeUrl(bad)).toBeNull();
});

it("sniffImage trusts bytes, not names", () => {
  expect(sniffImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.ext).toBe("jpg");
  expect(sniffImage(new TextEncoder().encode("RIFF0000WEBPVP8 "))?.ext).toBe("webp");
  expect(sniffImage(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  expect(sniffImage(new Uint8Array())).toBeNull();
});
