import demo from "./demo.json";
import { business, catalog } from "../business";
import { quantity, total, type RequestData } from "./request";
import { add, days, instant, minute } from "./time";
export type Config = Omit<typeof demo, "promos"> & {
  durationRates?: Record<
    string,
    { hourly?: number; packages?: Record<number, number> }
  >;
  customDelivery?: (miles: number) => number;
  promos: Record<string, { bps: number; fixed: number }>;
};
export const money = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    cents / 100,
  );
const portion = (cents: number, bps: number) =>
  Math.round((cents * bps) / 10000);
export interface DistanceProvider {
  lookup: (
    zip: string,
    config: Config,
  ) => { miles: number; fee: number } | undefined;
}
export const mockDistance: DistanceProvider = {
  lookup: (zip, c) =>
    /^\d{5}$/.test(zip)
      ? c.zones.find((z) => zip.startsWith(z.prefix))
      : undefined,
};
export function delivery(
  zip: string,
  c: Config = demo,
  provider: DistanceProvider = mockDistance,
) {
  const zone = provider.lookup(zip, c);
  if (!zone || zone.miles > Math.min(100, c.maxMiles)) return null;
  const over = Math.max(0, zone.miles - business.includedMiles);
  const rates: Record<string, number | undefined> = {
    mileage: Math.round(over * c.perMile * c.tripMultiplier),
    zone: zone.fee,
    flat: c.flat,
    tier: c.tiers.find((t) => zone.miles <= t.through)?.fee,
  };
  const fee =
    c.deliveryMode === "custom"
      ? c.customDelivery?.(zone.miles)
      : Object.hasOwn(rates, c.deliveryMode)
        ? rates[c.deliveryMode]
        : undefined;
  return fee === undefined ? null : { miles: zone.miles, fee: fee + c.base };
}
export function payment(
  amount: number,
  date: string,
  today: string,
  full = demo.fullWithinDeadline,
) {
  const deadline = add(date, -business.balanceDays);
  const due =
    full && today >= deadline
      ? amount
      : portion(amount, business.deposit * 100);
  return { due, balance: amount - due, deadline };
}
export function pricing(
  q: RequestData,
  today: string,
  c: Config = demo,
  provider: DistanceProvider = mockDistance,
) {
  const route = delivery(q.zip, c, provider);
  if (!total(q) || !route || quantity(q, "accessible") || q.extra === "Other")
    return null;
  const lines: { label: string; cents: number }[] = [];
  function line(label: string, cents: number) {
    if (!Number.isSafeInteger(cents)) throw Error("Invalid price");
    lines.push({ label, cents });
  }
  const extraDays = days(q.date, q.end);
  const minutes = q.endTime
    ? (instant(q.end, q.endTime) - instant(q.date, q.startTime)) / minute
    : 0;
  let additional = 0;
  for (const item of catalog) {
    const n = quantity(q, item.slug);
    if (!n) continue;
    if (item.cents === undefined) return null;
    const rule = c.durationRates?.[item.slug];
    const timed =
      minutes > 0
        ? (rule?.packages?.[minutes] ??
          (rule?.hourly !== undefined
            ? Math.round((rule.hourly * minutes) / 60)
            : undefined))
        : undefined;
    line(
      n +
        " × " +
        item.name +
        (timed !== undefined ? " · " + minutes + " min" : ""),
      (timed ?? item.cents) * n,
    );
    if (timed === undefined)
      additional += portion(item.cents, c.additionalDayBps) * n * extraDays;
  }
  const sum = () => lines.reduce((a, b) => a + b.cents, 0);
  if (additional) line(extraDays + " additional day(s)", additional);
  const rental = sum();
  if (c.holidays.includes(q.date.slice(5)))
    line("Holiday adjustment", portion(rental, c.holidayBps));
  else if ([0, 6].includes(new Date(q.date).getUTCDay()))
    line("Weekend adjustment", portion(rental, c.weekendBps));
  line("Delivery · ~" + route.miles + " miles", route.fee);
  if (c.cleaning) line("Cleaning", c.cleaning * total(q));
  if (["Both", "Generator"].includes(q.extra)) line("Generator", c.generator);
  if (["Both", "Attendant"].includes(q.extra)) line("Attendant", c.attendant);
  const promo = Object.hasOwn(c.promos, q.promo)
    ? c.promos[q.promo]
    : undefined;
  if (promo)
    line(q.promo, -Math.min(sum(), portion(sum(), promo.bps) + promo.fixed));
  line("Estimated tax", portion(sum(), c.taxBps));
  return {
    lines,
    amount: sum(),
    unknownPromo: !!q.promo && !promo,
    ...payment(sum(), q.date, today, c.fullWithinDeadline),
  };
}
