import { paid, payable, remaining, type Order } from "../../lib/sales/service";
import { money } from "../../lib/rentals/pricing";
import { local, instant, minute } from "../../lib/rentals/time";
import { Print } from "./actions";
import "./paper.css";
export function Paper({ order: o }: { order: Order }) {
  const c = o.customer,
    q = o.cart,
    b = o.bill,
    due = payable(o, new Date().getTime());
  const time = (ts: number) =>
    new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "America/Los_Angeles",
    }).format(ts);
  const start = instant(q.date, q.startTime);
  const row = (label: string, value: string, i?: number) => (
    <div className="billRow" key={i ?? label}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
  return (
    <>
      <article className="paper">
        <div className="billRow">
          <strong>Sunset Luxury Rentals</strong>
          <span>Riverside, CA</span>
        </div>
        <h2>
          {o.invoice ||
            (o.status === "Draft" ? "Draft invoice" : "Quote") + " · " + o.id}
        </h2>
        <p>
          {o.status} ·{" "}
          {remaining(o)
            ? paid(o)
              ? "Partially paid"
              : "Unpaid"
            : "Paid in full"}{" "}
          · Demo
        </p>
        <div className="billGrid">
          <div>
            <strong>{c.name}</strong>
            <br />
            {c.email}
            <br />
            {c.phone}
            <br />
            {c.street}, {c.city}, CA {c.zip}
          </div>
          <div>
            <strong>
              {q.event} · {q.guests} guests
            </strong>
            <br />
            {q.date} at {time(start)} PT
            {q.end !== q.date && " through " + q.end}
            <br />
            Setup around{" "}
            {time(
              o.arrival ?? start - Number(o.fields.lead || 180) * minute,
            )}{" "}
            PT
            <br />
            {o.units.join(", ")}
            <br />
            {!o.invoice && "Valid until " + local(o.expires) + " PT"}
          </div>
        </div>
        {b.lines.map((l, i) => row(l.label, money(l.cents), i))}
        <hr />
        {row("Total", money(b.amount))}
        {o.invoice ? (
          <>
            {row("Deposit received", money(Math.min(paid(o), b.due)))}
            {row("Total received", money(paid(o)))}
            {row("Balance · due " + b.deadline, money(remaining(o)))}
          </>
        ) : (
          <>
            {row(due === b.amount ? "Due now" : "Deposit due now", money(due))}
            {due < b.amount &&
              row("After deposit · due " + b.deadline, money(b.amount - due))}
          </>
        )}
        <p>{o.terms}</p>
        {o.note && <p>{o.note}</p>}
        {o.receipts.length > 0 && (
          <>
            <strong>Payment history</strong>
            {o.receipts.map((r, i) =>
              row(local(r.at) + " PT · " + r.method, money(r.cents), i),
            )}
          </>
        )}
      </article>
      <Print />
    </>
  );
}
