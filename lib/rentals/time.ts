import { business } from "../business";
export const minute = 60000,
  day = 86400000;
export const add = (date: string, n: number) =>
  new Date(Date.parse(date) + n * day).toISOString().slice(0, 10);
export const days = (a: string, b: string) =>
  (Date.parse(b) - Date.parse(a)) / day;
const fmt = new Intl.DateTimeFormat("sv-SE", {
  timeZone: business.zone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
export const local = (ms: number) => fmt.format(ms);
export const localDate = (ms: number) => local(ms).slice(0, 10);
// Pacific standard and daylight offsets. Round-trip both to reject gaps and folds.
export function instant(date: string, time: string) {
  const wall = Date.parse(date + "T" + time + ":00Z");
  const matches = [7, 8]
    .map((h) => wall + h * 60 * minute)
    .filter((ms) => Number.isFinite(ms) && local(ms) === date + " " + time);
  return matches.length === 1 ? matches[0] : NaN;
}
export type Interval = { start: number; end: number };
export const overlaps = (a: Interval, b: Interval) =>
  a.start < b.end && b.start < a.end;
export const calendarSpan = (a: Interval): Interval => ({
  start: instant(localDate(a.start), "00:00"),
  end: instant(add(localDate(a.end - 1), 1), "00:00"),
});
