/** Calendar-day helpers. Days are plain YYYY-MM-DD strings, so time zones never shift them. */
const DAY = 86_400_000;

export function toDay(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
const utc = (day: string) => Date.parse(`${day}T00:00:00Z`);

export function addDays(day: string, n: number): string {
  return new Date(utc(day) + n * DAY).toISOString().slice(0, 10);
}
export function daysBetween(from: string, to: string): number {
  return Math.round((utc(to) - utc(from)) / DAY);
}

/** Consecutive checked days ending today, or yesterday while today is still open. */
export function streak(days: Iterable<string>, today: string): number {
  const set = new Set(days);
  let cursor = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(cursor)) {
    n++;
    cursor = addDays(cursor, -1);
  }
  return n;
}

/** Next birthday; 29 February is celebrated on the 28th in common years. */
export function nextBirthday(birth: string, today: string): { inDays: number; age: number } {
  const [by, bm, bd] = birth.split("-").map(Number);
  const inYear = (y: number) => {
    const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    const d = bm === 2 && bd === 29 && !leap ? 28 : bd;
    return `${String(y).padStart(4, "0")}-${String(bm).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  };
  let year = Number(today.slice(0, 4));
  if (inYear(year) < today) year++;
  return { inDays: daysBetween(today, inYear(year)), age: year - by };
}

export function formatDay(day: string): string {
  return new Intl.DateTimeFormat("ru", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    utc(day),
  );
}

const rules = new Intl.PluralRules("ru");
export function plural(n: number, one: string, few: string, many: string): string {
  const r = rules.select(n);
  return `${n} ${r === "one" ? one : r === "few" ? few : many}`;
}
