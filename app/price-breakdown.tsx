import type { Config } from "../lib/rentals/pricing";
import Link from "next/link";
import { params } from "../lib/rentals/request";
import { mockDistance } from "../lib/rentals/pricing";
import demo from "../lib/rentals/demo.json";
import { pricing, delivery, money } from "../lib/rentals/pricing";
import { type RequestData, total } from "../lib/rentals/request";
import { business } from "../lib/business";
export function Breakdown({
  q,
  today,
  rates,
  inline = false,
}: {
  q: RequestData;
  today: string;
  rates: Config;
  inline?: boolean;
}) {
  const bill = pricing(q, today, rates),
    route = delivery(q.zip, rates);
  if (!q.zip) return <p>Add a delivery ZIP to see a mock delivery estimate.</p>;
  if (!route)
    return (
      <p>
        {mockDistance.lookup(q.zip, demo)
          ? "This trip is over 100 miles from Riverside. A representative must approve delivery and pricing."
          : "We don’t have a delivery estimate for this ZIP."}{" "}
        {!inline && (
          <Link className="underline" href={"/review?" + params(q)}>
            Speak with a representative →
          </Link>
        )}
      </p>
    );
  if (!total(q))
    return (
      <p>
        Estimated delivery to {q.zip} · {money(route.fee)} for about{" "}
        {route.miles} miles from Riverside. Simulated distance.
      </p>
    );
  if (!bill) return <p>This selection needs a custom quote.</p>;
  return (
    <aside className="estimate" aria-label="Price estimate">
      <div className="kicker">Demo estimate · {q.zip}</div>
      {bill.lines.map((l) => (
        <div key={l.label}>
          <span>{l.label}</span>
          <span>{money(l.cents)}</span>
        </div>
      ))}
      {bill.unknownPromo && (
        <p role="alert">Promo code not recognized. No discount applied.</p>
      )}
      <div className="grand">
        <strong>Estimated total</strong>
        <strong>{money(bill.amount)}</strong>
      </div>
      <div>
        <b>
          {bill.balance
            ? "Non-refundable deposit (" + business.deposit + "%)"
            : "Full payment at booking"}
        </b>
        <b>{money(bill.due)}</b>
      </div>
      <div>
        <span>Balance{bill.balance ? " due " + bill.deadline : ""}</span>
        <span>{money(bill.balance)}</span>
      </div>
      <small>
        {!bill.balance &&
          "Demo rule: full payment within seven days of delivery. "}
        Simulated mileage and rates. Final pricing requires a full address and a
        verified driving route. No payment is collected.
      </small>
    </aside>
  );
}
