import { delivery } from "../../lib/rentals/pricing";
import Link from "next/link";
import { catalog } from "../../lib/business";
import {
  defaults,
  parse,
  params,
  questions,
  quantity,
  total,
  type RequestData,
} from "../../lib/rentals/request";
import { currentFleet } from "../../lib/rentals/store";
import { localDate, add } from "../../lib/rentals/time";
import { cartTitle, recommend } from "../../lib/rentals/recommend";
import { Photo } from "../content";
import { Dates } from "../dates";
import { Estimate } from "../estimate";
export const metadata = { title: "Find Your Perfect Trailer" };
const labels = {
  event: "Event type",
  venue: "Venue",
  duration: "Rough duration (optional)",
  space: "Length available per trailer",
  facilities: "Existing restrooms",
  alcohol: "Serving alcohol?",
  access: "Accessibility needs?",
  extra: "Additional requirements",
};
export default async function Finder({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const input = await searchParams,
    { store, now } = currentFleet(),
    today = localDate(now);
  const result = parse({ ...input, guided: "1" }, today);
  const valid = result.success && result.data.date >= today;
  const q = valid ? (result.data as RequestData) : defaults(add(today, 3));
  const { options, empty, target, reasons } = recommend(store, q, now);
  const best = options[0],
    alt = options[1];
  const show = input.find === "1" && valid;
  const item = best && catalog.find((c) => quantity(best.cart, c.slug))!;
  return (
    <section className="wrap finder">
      <div className="kicker">Trailer finder</div>
      <h1>Find Your Perfect Trailer</h1>
      <p>
        Tell us about your event. We’ll compare sizes and check which trailers
        can arrive in time. No end time needed.
      </p>
      <div className="finderGrid">
        <form className="finderForm" key={params(q)} action="/finder#match">
          <input type="hidden" name="find" value="1" />
          <input type="hidden" name="promo" value={q.promo} />
          <label>
            Event type
            <select name="event" defaultValue={q.event}>
              {questions.event.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            Expected guests
            <input
              name="guests"
              required
              type="number"
              min="1"
              max="100000"
              defaultValue={q.guests}
            />
          </label>
          <Dates date={q.date} end={q.end} today={today} />
          <label>
            Event starts (PT)
            <input
              type="time"
              name="startTime"
              required
              defaultValue={q.startTime}
            />
          </label>
          <label>
            Delivery ZIP
            <input
              name="zip"
              required
              inputMode="numeric"
              pattern="[0-9]{5}"
              placeholder="92505"
              defaultValue={q.zip}
            />
          </label>
          {(Object.keys(questions) as (keyof typeof questions)[])
            .filter((k) => k !== "event")
            .map((k) => (
              <label key={k}>
                {labels[k]}
                <select name={k} defaultValue={q[k]}>
                  {questions[k].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            ))}
          <button className="btn">Find my trailer →</button>
        </form>
        <div className="match" id="match" aria-live="polite">
          {!valid ? (
            <p role="alert">
              Please check your event details. Dates must be today or later and
              span no more than 365 days.
            </p>
          ) : !show ? (
            <>
              <Photo item={catalog[1]} />
              <h3>What fits your event?</h3>
              <p>
                We’ll check guest count, space and availability together. If
                your plans are still taking shape, choose “Not sure” for
                duration.
              </p>
            </>
          ) : best ? (
            <>
              <div className="kicker">Suggested rental</div>
              <h3>{cartTitle(best.cart)}</h3>
              <Photo item={item} />
              <p>
                You expect {q.guests} guests.{" "}
                {reasons.length
                  ? "Our estimate accounts for " + reasons.join(", ") + ". "
                  : ""}
                We looked for space for {target} people. This option fits up to{" "}
                {best.capacity} and is available in the demo fleet for your
                dates.
              </p>
              {q.venue === "Remote site" && (
                <p>
                  For a remote site, confirm road access, water and generator
                  needs with the team.
                </p>
              )}
              {total(best.cart) > 1 && (
                <p>Allow a separate parking space for each trailer.</p>
              )}
              <Link
                className="btn"
                href={
                  "/availability?" + params(best.cart) + "&review=1#results"
                }
              >
                Review availability →
              </Link>
              {alt && (
                <Link
                  className="block underline my-4"
                  href={
                    "/availability?" + params(alt.cart) + "&review=1#results"
                  }
                >
                  Alternative · {cartTitle(alt.cart)}
                </Link>
              )}
              <Estimate q={best.cart} today={today} />
            </>
          ) : (
            <>
              <h3>Let’s plan this together</h3>
              {!delivery(q.zip) && <Estimate q={empty} today={today} />}
              <p>
                {q.access !== "No"
                  ? "Our team needs to verify accessibility and site requirements before suggesting equipment."
                  : q.extra === "Other"
                    ? "Tell us about your additional requirements in the quote form."
                    : "No available combination meets your space, timing and guest requirements. Try a different date or ask for a custom plan."}
              </p>
              <Link
                className="underline"
                href={"/availability?" + params(empty)}
              >
                Compare other dates
              </Link>
            </>
          )}
          {show && (
            <Link
              className="block underline my-4"
              href={"/quote?" + params(best?.cart ?? empty)}
            >
              Request a custom quote ↗
            </Link>
          )}
          <small>
            Illustrative guidance only. Confirm dimensions, access, utilities
            and capacity with the team. No reservation is held.
          </small>
        </div>
      </div>
    </section>
  );
}
