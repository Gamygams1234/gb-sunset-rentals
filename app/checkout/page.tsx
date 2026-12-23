import { californiaCities } from "../../lib/rentals/postal";
import { DeliveryForm } from "./city";
import { Progress } from "../progress";
import Link from "next/link";
import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { readDB } from "../../lib/admin/data";
import {
  parse,
  params,
  type RequestData,
  total,
} from "../../lib/rentals/request";
import { choices } from "../../lib/rentals/engine";
import { local, localDate } from "../../lib/rentals/time";
import { delivery, money, pricing } from "../../lib/rentals/pricing";
import { active } from "../../lib/rentals/checkout";
import { policy } from "../../lib/business";

import { Summary } from "./summary";
import "./checkout.css";
export const metadata = { title: "Checkout" };
export default async function Checkout({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const input = await searchParams,
    jar = await cookies(),
    db = readDB(),
    now = new Date().getTime(),
    today = localDate(now);
  const b = db.bookings.find(
    (x) => x.id === input.id && jar.get("slr-" + x.id)?.value === x.token,
  );
  const parsed = parse(input, today);
  const q = parsed.success ? (parsed.data as RequestData) : null;
  const selected =
    q && total(q) && q.date >= today
      ? choices(db, { ...q, window: "" }, now)[0]
      : null;
  const bill = q && pricing(q, today, db.rates);
  const back = q ? "/availability?" + params(q) + "#results" : "/availability";
  return (
    <section className="wrap checkout">
      <Progress step={input.id ? 2 : 1} />
      <div className="kicker">Sunset · Simulated checkout</div>
      <h1>{input.id ? "Review your reservation" : "Delivery & contact"}</h1>
      {input.error && <p role="alert">{input.error}</p>}
      {input.id ? (
        !b ? (
          <p>
            This checkout is private to the browser that started it.{" "}
            <Link href="/availability">Check availability</Link>
          </p>
        ) : !active(b) ? (
          <div className="paybox">
            <h3>{b.status}</h3>
            {b.status === "Confirmed" ? (
              <Link className="btn" href={"/confirmation?id=" + b.id}>
                View confirmation
              </Link>
            ) : (
              <Link href={"/availability?" + params(b.cart)}>
                Return to availability
              </Link>
            )}
          </div>
        ) : (
          <div className="paygrid">
            <div className="paygrid">
              <Summary b={b} />
              <aside className="paybox">
                <div className="kicker">What happens next</div>
                <h3>Before your event</h3>
                <p>
                  Keep your reservation number handy. Our team will confirm
                  access, setup and pickup arrangements with you.
                </p>
                <h3>On the day</h3>
                <p>
                  We’ll set up before your guests arrive. Your trailer is
                  reserved for the entire rental day.
                </p>
                <Link href="/faq">Read setup FAQs →</Link>
              </aside>
            </div>
            <div className="paybox">
              <h3>
                {b.status === "Pending approval"
                  ? "Awaiting owner approval"
                  : "Simulated payment"}
              </h3>
              <p>
                We’re holding your trailers and crew until{" "}
                <strong>{local(b.expires)} PT</strong>.
              </p>
              {b.status === "Pending approval" ? (
                <>
                  <p>
                    No payment has been taken. Refresh this page after the owner
                    approves your request.
                  </p>
                  <a className="btn" href={"/checkout?id=" + b.id}>
                    Refresh status
                  </a>
                </>
              ) : (
                <>
                  {b.payment === "Failed" && (
                    <p role="alert">
                      Simulated payment failed. Retry before your hold expires.
                    </p>
                  )}
                  <p>
                    {policy} For bookings within seven days, the full amount is
                    due today.
                  </p>
                  <form method="post" action="/booking">
                    <input type="hidden" name="id" value={b.id} />
                    <label className="accept">
                      <input
                        type="checkbox"
                        name="accept"
                        required
                        value="yes"
                      />{" "}
                      I accept the{" "}
                      <Link href="/terms" target="_blank">
                        rental terms
                      </Link>{" "}
                      and non-refundable deposit policy.
                    </label>
                    <button className="btn" name="op" value="pay">
                      Simulate payment of {money(b.bill.due)}
                    </button>
                    <button className="secondary" name="op" value="fail">
                      Test a declined payment
                    </button>
                  </form>
                </>
              )}
              <form method="post" action="/booking">
                <input type="hidden" name="id" value={b.id} />
                <button className="secondary" name="op" value="release">
                  Release hold and edit selection
                </button>
              </form>
            </div>
          </div>
        )
      ) : !q || !selected || !bill || bill.unknownPromo || q.access !== "No" ? (
        <div className="paybox">
          <p>
            Check your trailer selection, availability, delivery ZIP and
            promotion before continuing.
          </p>
          {q?.zip && !delivery(q.zip, db.rates) ? (
            <Link href={"/review?" + params(q)}>
              Speak with a representative
            </Link>
          ) : (
            <Link href={back}>Return to availability</Link>
          )}
        </div>
      ) : (
        <DeliveryForm
          initial={q}
          slot={selected.slot}
          nonce={randomUUID()}
          checkout={db.checkout}
          today={today}
          rates={db.rates}
          names={californiaCities}
          key={params(q)}
        />
      )}
    </section>
  );
}
