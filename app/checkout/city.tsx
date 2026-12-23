"use client";
import { useState } from "react";
import Link from "next/link";
import { questions, params, type RequestData } from "../../lib/rentals/request";
import {
  delivery,
  pricing,
  money,
  type Config,
} from "../../lib/rentals/pricing";
import { Itinerary } from "./summary";
import { Breakdown } from "../price-breakdown";
import type { Slot } from "../../lib/rentals/engine";
export function DeliveryForm({
  initial,
  slot,
  nonce,
  checkout,
  today,
  rates,
  names,
}: {
  initial: RequestData;
  slot: Slot;
  nonce: string;
  checkout: { minutes: number; mode: string };
  today: string;
  rates: Config;
  names: Record<string, string[]>;
}) {
  const [zip, setZip] = useState(initial.zip),
    [city, setCity] = useState("");
  const q = { ...initial, zip },
    complete = zip.length === 5,
    route = complete ? delivery(zip, rates) : null,
    review = complete && !route;
  const value = city.trim().replace(/\s+/g, " ").toLowerCase();
  const bad =
    !!route &&
    (!names[zip] ||
      (!!value && !names[zip].some((c) => c.toLowerCase() === value)));
  const bill = route && !bad ? pricing(q, today, rates) : null;
  return (
    <div className="paygrid">
      <form method="post" action="/booking" className="paybox">
        <input type="hidden" name="op" value="hold" />
        <input type="hidden" name="nonce" value={nonce} />
        {Object.entries(q)
          .filter(([key]) => !["event", "zip", "window"].includes(key))
          .map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
        <h3>Event details</h3>
        <p>Use fictional information. This demo stores your details locally.</p>
        <label>
          Event type
          <select name="event" defaultValue={q.event}>
            {questions.event.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Full name
          <input name="name" required minLength={2} maxLength={100} />
        </label>
        <div className="paypair">
          <label>
            Email
            <input type="email" name="email" required />
          </label>
          <label>
            Phone
            <input
              type="tel"
              name="phone"
              required
              minLength={10}
              maxLength={25}
            />
          </label>
        </div>
        <label>
          Street address
          <input name="street" required minLength={5} maxLength={150} />
        </label>
        <div className="paypair">
          <label>
            City
            <input
              name="city"
              required
              minLength={2}
              maxLength={80}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              aria-invalid={bad}
            />
          </label>
          <label>
            California ZIP
            <input
              name="zip"
              required
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={5}
              pattern="[0-9]{5}"
              value={zip}
              onChange={(e) =>
                setZip(e.target.value.replace(/[^0-9]/g, "").slice(0, 5))
              }
              aria-describedby="delivery-feedback"
              aria-invalid={bad}
            />
          </label>
        </div>
        <div id="delivery-feedback" aria-live="polite">
          {!complete ? (
            "Enter a five-digit delivery ZIP."
          ) : review ? (
            <Breakdown q={q} today={today} rates={rates} />
          ) : bad ? (
            <div id="city-warning" role="alert">
              Check the city and ZIP. They must match before we can price
              delivery.{" "}
              <Link href={"/quote?" + params(q)}>Request a custom quote</Link>
            </div>
          ) : zip !== initial.zip && bill ? (
            <div className="updatedPrice">
              Updated total for {zip} · {money(bill.amount)}
              <br />
              Delivery · {money(route!.fee)} · Due at booking ·{" "}
              {money(bill.due)}
            </div>
          ) : (
            "Changing the ZIP updates your delivery estimate."
          )}
        </div>
        <input type="hidden" name="state" value="CA" />
        <label>
          Site access or setup notes (optional)
          <textarea name="notes" maxLength={600} />
        </label>
        <p>
          Next, we’ll hold your selection for {checkout.minutes} minutes.{" "}
          {checkout.mode === "request"
            ? "Owner approval is required before payment."
            : "You’ll review the total before simulating payment."}
        </p>
        <button disabled={!complete || bad || review} className="btn">
          {checkout.mode === "request" ? "Request approval" : "Hold and review"}
        </button>
      </form>
      <aside className="paybox">
        <Itinerary q={q} job={slot} />
        {complete && !bad && !review ? (
          <Breakdown q={q} today={today} rates={rates} />
        ) : (
          <p>Delivery pricing pending</p>
        )}
        <Link href={"/availability?" + params(q) + "#results"}>
          Edit selection
        </Link>
      </aside>
    </div>
  );
}
