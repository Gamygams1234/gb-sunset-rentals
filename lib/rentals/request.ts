import { z } from "zod";
import { catalog } from "../business";
import { add, days, instant } from "./time";
const slug = z
  .string()
  .refine(
    (x) => !x || catalog.some((c) => c.slug === x),
    "Choose a trailer type",
  );
const date = z.iso
  .date()
  .refine((x) => x >= "2000-01-01" && x <= "9998-12-31", "Choose a valid date");
const count = z.coerce.number().int().min(0).max(99);
export const questions = {
  event: ["Wedding", "Corporate event", "Private party", "Festival", "Other"],
  venue: ["Outdoor venue", "Backyard", "Indoor venue", "Remote site", "Other"],
  duration: ["Not sure", "Up to 4 hours", "4–8 hours", "All night"],
  space: ["Not sure", "17–18 ft", "19–23 ft", "24 ft or more", "Under 17 ft"],
  facilities: ["None", "Some available"],
  alcohol: ["Not sure", "Yes", "No"],
  access: ["No", "Yes", "Not sure"],
  extra: ["None", "Generator", "Attendant", "Both", "Other"],
} as const;
export const selection = z
  .object({
    early: z.enum(["0", "1"]).default("0"),
    late: z.enum(["0", "1"]).default("0"),
    date,
    end: date,
    startTime: z.iso.time({ precision: -1 }),
    endTime: z.union([z.literal(""), z.iso.time({ precision: -1 })]),
    event: z.enum(questions.event).default("Wedding"),
    venue: z.enum(questions.venue).default("Outdoor venue"),
    duration: z.enum(questions.duration).default("Not sure"),
    space: z.enum(questions.space).default("Not sure"),
    facilities: z.enum(questions.facilities).default("None"),
    alcohol: z.enum(questions.alcohol).default("Not sure"),
    access: z.enum(questions.access).default("No"),
    extra: z.enum(questions.extra).default("None"),
    promo: z.string().trim().toUpperCase().max(24).default(""),
    guided: z.enum(["0", "1"]).default("0"),
    zip: z
      .string()
      .regex(/^([0-9]{5})?$/, "Enter a five-digit ZIP")
      .default(""),
    guests: z.coerce.number().int().min(1).max(100000).default(100),
    category: slug.default(""),
    window: z
      .string()
      .regex(/^(\d{4}-\d{4}-[01]-[01])?$/)
      .default(""),
    ...Object.fromEntries(catalog.map((c) => [c.slug, count.default(0)])),
  })
  .superRefine((q, ctx) => {
    const length = days(q.date, q.end);
    if (
      length < 0 ||
      length > 365 ||
      !(
        instant(q.date, q.startTime) <
        (q.endTime
          ? instant(q.end, q.endTime)
          : instant(add(q.end, 1), "00:00"))
      )
    )
      ctx.addIssue({
        code: "custom",
        message:
          "Choose an end after the start, within 365 days. Avoid skipped or repeated Pacific clock times.",
      });
  });
export type RequestData = z.infer<typeof selection> &
  Record<string, string | number>;
export function defaults(date: string) {
  return selection.parse({
    date,
    end: date,
    startTime: "12:00",
    endTime: "17:00",
  }) as RequestData;
}
export function parse(input: Record<string, unknown>, today: string) {
  const date = input.date ?? add(today, 3);
  return selection.safeParse({
    date,
    end: date,
    startTime: "12:00",
    ...input,
    endTime: "",
    early: "0",
    late: "0",
  });
}
export const quantity = (q: RequestData, k: string) => Number(q[k] || 0);
export const total = (q: RequestData) =>
  catalog.reduce((n, c) => n + quantity(q, c.slug), 0);
export function params(q: RequestData) {
  return new URLSearchParams(
    Object.entries(q).map(([k, v]) => [k, String(v)]),
  ).toString();
}
export function describe(q: RequestData) {
  return [
    ...catalog
      .filter((c) => quantity(q, c.slug))
      .map((c) => quantity(q, c.slug) + " × " + c.name),
    "Event date " +
      q.date +
      " " +
      q.startTime +
      (q.date === q.end ? "" : " through " + q.end) +
      " PT · ZIP " +
      (q.zip || "pending"),
    q.guests + " guests",
    q.guided === "1"
      ? [
          q.event,
          q.venue,
          "Duration: " + q.duration,
          "Space: " + q.space,
          "Restrooms: " + q.facilities,
          "Alcohol: " + q.alcohol,
          "Access needs: " + q.access,
        ].join(" · ")
      : "",
    q.extra !== "None" ? "Extras: " + q.extra : "",
    q.promo ? "Promo: " + q.promo : "",
    q.window
      ? "Estimated arrival around " +
        (Number(q.window.slice(0, 2)) % 12 || 12) +
        ":" +
        q.window.slice(2, 4) +
        (Number(q.window.slice(0, 2)) < 12 ? " AM" : " PM") +
        " PT · Pickup after the event"
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}
