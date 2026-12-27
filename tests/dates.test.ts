import { describe, expect, it } from "vitest";
import { addDays, nextBirthday, plural, streak } from "@/lib/dates";

describe("streak", () => {
  const today = "2026-03-01";
  it("counts back from today across a month boundary", () => {
    expect(streak(["2026-03-01", "2026-02-28", "2026-02-27", "2026-02-20"], today)).toBe(3);
  });
  it("keeps the streak while today is still unchecked", () => {
    expect(streak(["2026-02-28", "2026-02-27"], today)).toBe(2);
  });
  it("is zero after a missed day", () => {
    expect(streak(["2026-02-27"], today)).toBe(0);
    expect(streak([], today)).toBe(0);
  });
});

describe("nextBirthday", () => {
  it("handles today, later this year and next year", () => {
    expect(nextBirthday("1990-05-10", "2026-05-10")).toEqual({ inDays: 0, age: 36 });
    expect(nextBirthday("1990-05-11", "2026-05-10")).toEqual({ inDays: 1, age: 36 });
    expect(nextBirthday("1990-05-09", "2026-05-10")).toEqual({ inDays: 364, age: 37 });
  });
  it("moves 29 February to the 28th in common years only", () => {
    expect(nextBirthday("2000-02-29", "2026-02-28").inDays).toBe(0);
    expect(nextBirthday("2000-02-29", "2028-02-28").inDays).toBe(1);
  });
});

it("addDays crosses years", () => expect(addDays("2026-12-31", 1)).toBe("2027-01-01"));
it("plural uses Russian forms", () => {
  expect([1, 2, 5, 11, 21].map((n) => plural(n, "день", "дня", "дней"))).toEqual(["1 день", "2 дня", "5 дней", "11 дней", "21 день"]);
});
