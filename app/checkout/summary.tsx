import { money } from "../../lib/rentals/pricing";
import { cartTitle } from "../../lib/rentals/recommend";
import type { Booking } from "../../lib/rentals/checkout";
import type { RequestData } from "../../lib/rentals/request";
import type { Job } from "../../lib/rentals/engine";
const fmt = (ms: number) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(ms);
export function Itinerary({
  q,
  job,
}: {
  q: RequestData;
  job: Pick<Job, "delivery" | "pickup">;
}) {
  return (
    <>
      <h3>{cartTitle(q)}</h3>
      <p>
        {q.date}
        {q.date !== q.end ? " through " + q.end : ""} ·{" "}
        {(Number(q.startTime.slice(0, 2)) % 12 || 12) +
          q.startTime.slice(2) +
          (Number(q.startTime.slice(0, 2)) >= 12 ? " PM" : " AM")}{" "}
        PT
        <br />
        {q.guests} guests · ZIP {q.zip}
      </p>
      <p>
        Estimated arrival · {fmt(job.delivery.start)} PT
        <br />
        Provisional pickup · {fmt(job.pickup.start)} PT
      </p>
      <small>
        We’ll confirm pickup timing with you. No end time is required.
      </small>
    </>
  );
}
export function Summary({ b }: { b: Booking }) {
  const balance = b.confirmed ? b.bill.amount - b.paid : b.bill.balance;
  return (
    <div className="paybox">
      <div className="kicker">
        {b.id} · {b.status}
      </div>
      <Itinerary q={b.cart} job={b.assignment} />
      <p>
        {b.customer.name} · {b.cart.event}
        <br />
        {b.customer.street}, {b.customer.city}, CA {b.customer.zip}
      </p>
      {b.bill.lines.map((l) => (
        <div className="cost" key={l.label}>
          <span>{l.label}</span>
          <span>{money(l.cents)}</span>
        </div>
      ))}
      <div className="cost grand">
        <strong>Order total</strong>
        <strong>{money(b.bill.amount)}</strong>
      </div>
      <div className="cost">
        <b>
          {b.paid
            ? "Simulated payment"
            : b.bill.balance
              ? "30% non-refundable deposit"
              : "Full payment due"}
        </b>
        <b>{money(b.paid || b.bill.due)}</b>
      </div>
      <div className="cost">
        <span>Remaining balance {balance ? "due " + b.bill.deadline : ""}</span>
        <span>{money(balance)}</span>
      </div>
      <small>Simulated mileage and payment. No real charges.</small>
    </div>
  );
}
