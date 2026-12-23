import { catalog } from "../business";
import { choices, type Store } from "./engine";
import { quantity, total, type RequestData } from "./request";
import demo from "./demo.json";
import { days } from "./time";
export function recommend(
  store: Store,
  q: RequestData,
  now: number,
  r = demo.rules,
) {
  const reasons: string[] = [];
  let demand = q.guests;
  function adjust(factor: number, why: string) {
    demand *= factor;
    reasons.push(why);
  }
  if (q.event === "Wedding") adjust(r.wedding, "a wedding reception");
  if (q.event === "Festival") adjust(r.festival, "festival traffic");
  if (q.duration === "All night" || days(q.date, q.end) > 0)
    adjust(r.long, "extended use");
  else if (q.duration === "Up to 4 hours") adjust(r.short, "a shorter event");
  if (q.alcohol === "Yes") adjust(r.alcohol, "alcohol service");
  if (q.facilities === "Some available")
    adjust(r.existing, "existing facilities");
  const target = Math.ceil(demand - 1e-8);
  const length = q.space === "Under 17 ft" ? 0 : parseInt(q.space) || Infinity;
  const empty = {
    ...q,
    category: "",
    window: "",
    guided: "1" as const,
    ...Object.fromEntries(catalog.map((c) => [c.slug, 0])),
  };
  const candidates: { cart: RequestData; capacity: number }[] = [];
  if (q.access === "No" && q.extra !== "Other") {
    const units = catalog.filter(
      (c) => c.guests && c.length && c.length <= length,
    );
    const max = choices(store, empty, now)[0];
    function visit(i: number, cart: RequestData, capacity: number) {
      if (capacity >= target) {
        const match = choices(store, cart, now)[0];
        if (match)
          candidates.push({
            cart: { ...cart, window: match.slot.key },
            capacity,
          });
        return;
      }
      const item = units[i];
      if (!item || !max) return;
      for (
        let n = 0;
        n <=
        Math.min(
          max.room - total(cart),
          store.units.filter((u) => u.category === item.slug).length,
        );
        n++
      )
        visit(i + 1, { ...cart, [item.slug]: n }, capacity + n * item.guests!);
    }
    visit(0, empty, 0);
  }
  candidates.sort(
    (a, b) => total(a.cart) - total(b.cart) || a.capacity - b.capacity,
  );
  return { target, reasons, options: candidates.slice(0, 2), empty };
}
export function cartTitle(q: RequestData) {
  return catalog
    .filter((c) => quantity(q, c.slug))
    .map((c) => quantity(q, c.slug) + " × " + c.name)
    .join(" + ");
}
