import { cartTitle, recommend } from "../../lib/rentals/recommend";
import { Progress } from "../progress";
import { Rental, Quantity } from "./rental";
import { readDB } from "../../lib/admin/data";
import { Dates } from "../dates";
import { questions } from "../../lib/rentals/request";
import Link from "next/link";
import { catalog } from "../../lib/business";
import { add, days, local, localDate } from "../../lib/rentals/time";
import { currentFleet } from "../../lib/rentals/store";
import { choices, type Store } from "../../lib/rentals/engine";
import {
  defaults,
  params,
  parse,
  quantity,
  total,
  type RequestData,
} from "../../lib/rentals/request";
import { Photo } from "../content";
import "./planner.css";
export const metadata = { title: "Trailer availability" };
const url = (q: RequestData) => "/availability?" + params(q);
function clock(time: string) {
  const [h, m] = time.split(":");
  return (Number(h) % 12 || 12) + ":" + m + (Number(h) < 12 ? " AM" : " PM");
}
function dayLabel(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
function Calendar({
  q,
  store,
  now,
  month,
}: {
  q: RequestData;
  store: Store;
  now: number;
  month: string;
}) {
  const first = month + "-01",
    next = add(first, 31).slice(0, 7) + "-01";
  const previous = add(first, -1).slice(0, 7);
  const today = localDate(now);
  const label = new Date(first).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return (
    <div className="month panel">
      <div className="flex justify-between items-center">
        {previous >= today.slice(0, 7) ? (
          <Link
            prefetch={false}
            aria-label="Previous month"
            href={url(q) + "&month=" + previous}
          >
            ←
          </Link>
        ) : (
          <span />
        )}
        <h3>{label}</h3>
        {next < "9999" && (
          <Link
            prefetch={false}
            aria-label="Next month"
            href={url(q) + "&month=" + next.slice(0, 7)}
          >
            →
          </Link>
        )}
      </div>
      <div className="dates">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((x) => (
          <b key={x}>{x}</b>
        ))}
        {Array.from({ length: new Date(first).getUTCDay() }, (_, i) => (
          <span key={"pad" + i} />
        ))}
        {Array.from({ length: days(first, next) }, (_, i) => {
          const date = add(first, i);
          if (date < today) return <span key={date}>{i + 1}</span>;
          const other = { ...q, date, end: add(date, days(q.date, q.end)) };
          const best = choices(store, other, now)[0];
          const state = !best
            ? "Unavailable"
            : best.amount <= Math.max(1, total(q))
              ? "Limited"
              : "Available";
          return (
            <Link
              prefetch={false}
              key={date}
              href={url(other)}
              aria-label={date + " " + state}
              aria-current={q.date === date ? "date" : undefined}
              className={state}
            >
              {i + 1}
            </Link>
          );
        })}
      </div>
      <div className="legend">
        {["Available", "Limited", "Unavailable"].map((x) => (
          <span key={x} className={x}>
            {x}
          </span>
        ))}
      </div>
      <small>
        Choose a start date to move the whole event. Colors reflect applied
        filters and quantities. Limited means one option or no spare capacity
        for your group.
      </small>
    </div>
  );
}
export default async function Availability({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const input = await searchParams,
    { now, store } = currentFleet(),
    today = localDate(now);
  const parsed = parse({ ...input, early: "0", late: "0", window: "" }, today);
  const valid = parsed.success && parsed.data.date >= today;
  const q = valid
    ? (parsed.data as RequestData)
    : { ...defaults(add(today, 3)), endTime: "" };

  const month =
    typeof input.month === "string" &&
    /^\d{4}-(0[1-9]|1[0-2])$/.test(input.month) &&
    input.month >= today.slice(0, 7) &&
    input.month < "9999"
      ? input.month
      : q.date.slice(0, 7);
  const options = choices(store, { ...q, window: "" }, now);
  const picked = options.find((o) => o.slot.key === q.window) || options[0];
  const suggestion =
    valid && picked ? recommend(store, q, now).options[0] : undefined;
  const best =
    suggestion &&
    catalog.every(
      (c) =>
        !quantity(suggestion.cart, c.slug) ||
        ((!q.category || q.category === c.slug) &&
          quantity(suggestion.cart, c.slug) <= picked.counts[c.slug]),
    )
      ? suggestion
      : undefined;
  const chosen = { ...q, window: picked?.slot.key || "" };
  const clear = {
    ...q,
    ...Object.fromEntries(catalog.map((c) => [c.slug, 0])),
    window: "",
  };
  return (
    <section className="wrap planner">
      <Progress step={0} />
      <div className="kicker">01 · Plan your rental</div>
      <h1>Trailer availability</h1>
      <p>
        Demo fleet · Pacific time · Allow {store.settings.notice / 60} hours
        before delivery. No end time needed.{" "}
        <Link className="underline font-bold" href={"/finder?" + params(q)}>
          Find your perfect trailer →
        </Link>
      </p>
      {!valid && (
        <p role="alert">
          Check your dates, times, ZIP and quantities. Choose a future event
          ending within 365 days. Skipped or repeated clock times are invalid.
          Showing default dates.
        </p>
      )}
      <div className="plannerGrid">
        <form className="filters panel" action="/availability" key={params(q)}>
          {catalog.map((c) => (
            <input
              type="hidden"
              key={c.slug}
              name={c.slug}
              value={quantity(q, c.slug)}
            />
          ))}
          <Dates date={q.date} end={q.end} today={today} />
          {[...Object.keys(questions), "guided", "promo"].map((k) => (
            <input key={k} type="hidden" name={k} value={q[k]} />
          ))}{" "}
          <label>
            Event starts
            <input
              required
              type="time"
              name="startTime"
              defaultValue={q.startTime}
            />
          </label>
          <label>
            Delivery ZIP
            <input
              data-lpignore="true"
              name="zip"
              inputMode="numeric"
              pattern="[0-9]{5}"
              placeholder="Enter ZIP code"
              defaultValue={q.zip}
            />
          </label>
          <label>
            Guests
            <input
              required
              type="number"
              min="1"
              max="100000"
              data-lpignore="true"
              name="guests"
              defaultValue={q.guests}
            />
          </label>
          <label>
            Trailer type
            <select name="category" defaultValue={q.category}>
              <option value="">All trailers</option>
              {catalog.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <button className="btn">Apply filters</button>
        </form>
        <Calendar q={q} month={month} store={store} now={now} />
      </div>
      <div id="results">
        <strong>
          {dayLabel(q.date)}
          {q.date !== q.end ? " – " + dayLabel(q.end) : ""} · Starts at{" "}
          {clock(q.startTime)} PT
        </strong>
        {!picked ? (
          <p role="status">
            No matching availability. Try another date or request a custom quote
            for your event.
          </p>
        ) : (
          <div className="arrival panel my-6">
            <div>
              <div className="kicker">Estimated arrival</div>
              <h3 className="mt-3">
                Around {clock(local(picked.slot.delivery.start).slice(11))} PT
              </h3>
              <p>
                We’ll set up before your guests arrive and pick up the trailer
                after your event.
              </p>
            </div>
            <small>
              Exclusive use for{" "}
              {q.date === q.end ? "the day" : "your rental dates"}. We’ll
              confirm pickup with you. For planning, we allow for next-morning
              pickup.
            </small>
          </div>
        )}{" "}
        <div className="kicker mt-10">02 · Trailer selection</div>
        <div className="heading">
          <h2>Choose your trailers</h2>
          <Link className="underline" href={url({ ...clear, category: "" })}>
            Clear selection & filter
          </Link>
        </div>
        <Rental
          key={params(chosen)}
          initial={chosen}
          today={today}
          rates={readDB().rates}
          room={picked?.room ?? 0}
        >
          {" "}
          {Object.entries(q)
            .filter(
              ([k]) =>
                !["window", "extra", "promo", "endTime", "zip"].includes(k) &&
                !catalog.some((c) => c.slug === k),
            )
            .map(([k, v]) => (
              <input key={k} name={k} type="hidden" value={v} />
            ))}
          <input type="hidden" name="window" value={chosen.window} />{" "}
          {best && (
            <div className="sizeAdvice">
              <div className="kicker">Our recommendation</div>
              <h3>
                For {q.guests} guests, we recommend{" "}
                {total(best.cart) === 1
                  ? "the " +
                    catalog.find((c) => quantity(best.cart, c.slug))!.name +
                    " trailer"
                  : cartTitle(best.cart)}
                .
              </h3>
              <p>
                Based on your event details, this setup accommodates up to{" "}
                {best.capacity} guests.
                {!q.category &&
                total(best.cart) === 1 &&
                catalog.some(
                  (c) =>
                    c.guests! > best.capacity &&
                    picked.counts[c.slug] > 0 &&
                    c.length! <= (parseInt(q.space) || Infinity),
                )
                  ? " Prefer more room? Choose a larger trailer below."
                  : ""}
              </p>
            </div>
          )}
          <div className="cards mt-6">
            {catalog.map((c) => {
              const n = quantity(q, c.slug);
              if (q.category && q.category !== c.slug && !n)
                return (
                  <input type="hidden" key={c.slug} name={c.slug} value="0" />
                );
              const max = picked?.counts[c.slug] ?? 0;
              return (
                <article className="panel" key={c.slug}>
                  {best && quantity(best.cart, c.slug) > 0 && (
                    <strong className="suggestedSize">
                      Recommended
                      {total(best.cart) > 1
                        ? " × " + quantity(best.cart, c.slug)
                        : ""}
                    </strong>
                  )}
                  <Link
                    href={"/trailers/" + c.slug + "?" + params(chosen)}
                    className="card block"
                  >
                    <Photo item={c} />
                    <h3 className="mt-4">{c.name} ↗</h3>
                  </Link>
                  <p>
                    {c.guests
                      ? "Up to " + c.guests + " guests"
                      : "Details pending"}{" "}
                    · {max} available{" "}
                    {c.cents && (
                      <>
                        <br />
                        From ${(c.cents / 100).toLocaleString("en-US")}
                      </>
                    )}
                  </p>
                  <Quantity
                    key={n}
                    name={c.slug}
                    title={c.name}
                    allowChoice={Boolean(
                      best &&
                      total(best.cart) === 1 &&
                      max &&
                      c.guests! >= best.capacity &&
                      c.length! <= (parseInt(q.space) || Infinity),
                    )}
                    n={n}
                    max={Math.max(n, max)}
                  />
                </article>
              );
            })}
          </div>
          <div className="extras">
            <label>
              Optional services
              <select name="extra" defaultValue={q.extra}>
                {questions.extra.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Promo code
              <input
                name="promo"
                maxLength={24}
                placeholder="Try SUNSET10"
                defaultValue={q.promo}
              />
            </label>
          </div>
        </Rental>
      </div>
    </section>
  );
}
