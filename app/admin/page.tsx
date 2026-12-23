import { Contacts, Dashboard, QuickBooking } from "./desk";
import { SalesPanel } from "./sales";
import { WebOrders } from "./orders";
import Link from "next/link";
import { cookies } from "next/headers";
import { catalog } from "../../lib/business";
import { readDB, role, warnings } from "../../lib/admin/data";
import { fields } from "../../lib/admin/operations";
import { add, local, localDate } from "../../lib/rentals/time";
import { limits } from "../../lib/rentals/engine";
import { money } from "../../lib/rentals/pricing";
import { Confirm, Schedule } from "./widgets";
import { Editor } from "./editor";
import "./ops.css";
export const metadata = { title: "Rental operations" };
const tabs = {
  overview: "Overview",
  calendar: "Calendar",
  contacts: "Customers & leads",
  online: "Online bookings",
  orders: "Custom orders",
  invoices: "Invoices",
  jobs: "Reservations",
  blocks: "Closures & maintenance",
  capacity: "Staffing & capacity",
  inventory: "Trailer inventory",
  reviews: "Delivery reviews",
  rates: "Pricing",
  mail: "Email activity",
  editor: "Website editor",
};
const weekdays = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const input = await searchParams,
    access = await role();
  if (!access)
    return (
      <section className="ops wrap">
        <div className="box">
          <div className="kicker">Local demonstration</div>
          <h1>Rental operations</h1>
          <p>
            Choose a demo role on this computer. Use fictional information only.
          </p>
          <form method="post" action="/manage" className="actions">
            <input name="op" type="hidden" value="login" />
            <button className="primary" name="access" value="owner">
              Open as owner
            </button>
            <button name="access" value="editor">
              Open as editor
            </button>
          </form>
        </div>
      </section>
    );
  const owner = access === "owner",
    tab = !owner
      ? "editor"
      : Object.hasOwn(tabs, input.tab)
        ? (input.tab as keyof typeof tabs)
        : "overview";
  const now = new Date().getTime(),
    today = localDate(now),
    db = readDB(now),
    s = db.settings;
  const date =
    /^\d{4}-\d{2}-\d{2}$/.test(input.date) &&
    Number.isFinite(Date.parse(input.date))
      ? input.date
      : add(today, 3);
  const jobs = db.jobs
    .filter((j) => !j.expires || j.expires > now)
    .sort((a, b) => a.delivery.start - b.delivery.start);
  const conflicts = warnings(db, now),
    pending = db.reviews.filter((r) => r.status === "Pending");
  const unit = db.units.find((u) => u.id === input.id),
    job = jobs.find((j) => j.id === input.id);
  const selected = db.blocks[Number(input.id)];
  const idx = selected?.series
      ? db.blocks.findIndex((b) => b.series === selected.series)
      : Number(input.id),
    block = db.blocks[idx],
    week = weekdays[Number(input.week)] ? Number(input.week) : 0;
  const scope =
    input.mode === "weekday"
      ? "weekday"
      : input.mode === "date"
        ? "date"
        : "base";
  const values =
    scope === "base"
      ? s.limits
      : scope === "weekday"
        ? s.weekly[week] || {}
        : s.overrides[date] || {};
  const hidden = (op: string, id = "") => (
    <>
      <input type="hidden" name="rev" value={db.revision} />
      <input type="hidden" name="op" value={op} />
      <input type="hidden" name="tab" value={tab} />
      <input type="hidden" name="id" value={id} />
    </>
  );
  const link = (t: string, label: string, id = "") => (
    <a href={"/admin?tab=" + t + (id ? "&id=" + encodeURIComponent(id) : "")}>
      {label}
    </a>
  );
  const number = (name: string, label: string, value?: number | string) => (
    <label key={name}>
      {label}
      <input name={name} type="number" min="0" defaultValue={value} />
    </label>
  );
  const day = (name: string, label: string, value: string) => (
    <label>
      {label}
      <input name={name} required type="date" defaultValue={value} />
    </label>
  );
  const time = (name: string, label: string, value: string) => (
    <label>
      {label}
      <input name={name} required type="time" defaultValue={value} />
    </label>
  );
  const list = (
    <div className="box">
      <h2>Schedule</h2>
      {jobs.length === 0 && <p>No active reservations.</p>}
      {jobs.map((j) => (
        <div className="opline" key={j.id}>
          <div>
            <strong>{j.name || j.id}</strong> ·{" "}
            {db.bookings.find((b) => b.id === j.id)?.status ??
              (j.expires ? "Active hold" : "Confirmed")}
            <br />
            {local(j.delivery.start)} → {local(j.pickup.start)} PT
            <br />
            {j.units.map((u) => u.id).join(", ")}
          </div>
          <QuickBooking db={db} id={j.id} />
          {link(
            db.bookings.some((b) => b.id === j.id) ? "online" : "jobs",
            "Manage",
            j.id,
          )}
        </div>
      ))}
    </div>
  );
  return (
    <section className="ops wrap workspace">
      <div className="opline">
        <div className="kicker">Sunset · {access} demo</div>
        <form method="post" action="/manage">
          <button name="op" value="logout">
            Sign out
          </button>
        </form>
      </div>
      <div className="opsLayout">
        <aside>
          {Object.entries(tabs)
            .filter(([k]) => owner || k === "editor")
            .map(([k, label]) => (
              <a
                key={k}
                href={"/admin?tab=" + k}
                data-section={
                  (
                    {
                      overview: "Workspace",
                      contacts: "Sales",
                      jobs: "Operations",
                      rates: "Business",
                    } as Record<string, string>
                  )[k]
                }
                aria-current={k === tab ? "page" : undefined}
              >
                {label}
              </a>
            ))}
          <Link href="/">View website ↗</Link>
        </aside>
        <div className="opsBody">
          <h1>{tabs[tab]}</h1>
          {input.saved && (
            <p className="notice" role="status">
              Saved · {input.saved}
            </p>
          )}
          {input.error && <p role="alert">{input.error}</p>}
          {owner && conflicts.length > 0 && (
            <div role="alert">
              Existing commitments need attention. No reservations were
              canceled.
              {conflicts.map((c, i) => (
                <div key={i}>{c}</div>
              ))}
            </div>
          )}
          {tab === "contacts" && (
            <Contacts db={db} today={today} input={input} />
          )}
          {tab === "overview" && (
            <>
              <Dashboard db={db} />
              <div className="metrics compactStats">
                {[
                  [
                    db.units.filter((u) => u.active && !u.maintenance).length,
                    "In service",
                  ],
                  [
                    jobs.filter((j) => j.pickup.end > now && !j.expires).length,
                    "Upcoming jobs",
                  ],
                  [pending.length, "Awaiting review"],
                  [conflicts.length, "Conflicts"],
                ].map(([value, label]) => (
                  <div key={label}>
                    <b>{value}</b>
                    {label}
                  </div>
                ))}
              </div>
              <div className="actions">
                {link("jobs", "New reservation")}
                {link("online", "Online bookings (" + db.bookings.length + ")")}
                {link("blocks", "Block availability")}
                {link("capacity", "Adjust staffing")}
                {link("reviews", "Review deliveries")}
              </div>
              {list}
              <div className="box">
                <h2>Next seven days</h2>
                <small>Scheduled units / daily limits · Pacific time</small>
                <div className="opline">
                  <b>Date</b>
                  <b>Jobs</b>
                  <b>Deliveries</b>
                  <b>Pickups</b>
                </div>
                {Array.from({ length: 7 }, (_, i) => {
                  const d = add(today, i),
                    l = limits(s, d),
                    out = jobs.filter((j) => localDate(j.delivery.start) === d),
                    incoming = jobs.filter(
                      (j) => localDate(j.pickup.start) === d,
                    );
                  return (
                    <a
                      key={d}
                      className="opline"
                      href={"/admin?tab=capacity&mode=date&date=" + d}
                    >
                      <span>{d.slice(5)}</span>
                      <span>
                        {out.length}/{l.jobs ?? "∞"}
                      </span>
                      <span>
                        {out.reduce((a, j) => a + j.units.length, 0)}/
                        {l.deliveries}
                      </span>
                      <span>
                        {incoming.reduce((a, j) => a + j.units.length, 0)}/
                        {l.pickups}
                      </span>
                    </a>
                  );
                })}
              </div>
              <div className="box">
                <h2>Recent changes</h2>
                {db.log.slice(0, 8).map((e, i) => (
                  <div key={i}>{e}</div>
                ))}
                {!db.log.length && "No changes yet."}
              </div>
            </>
          )}
          {tab === "calendar" && (
            <div className="box">
              <p>
                Pacific time · Select a date to block it or an event to manage
                it.
              </p>
              <Schedule
                today={today}
                events={[
                  ...jobs.map((j) => ({
                    title:
                      (j.expires ? "Hold · " : "Rental · ") + (j.name || j.id),
                    start: local(j.delivery.start).replace(" ", "T"),
                    end: local(j.pickup.end).replace(" ", "T"),
                    color: j.expires ? "#855300" : "#247058",
                    url:
                      "/admin?tab=" +
                      (db.bookings.some((b) => b.id === j.id)
                        ? "online"
                        : "jobs") +
                      "&id=" +
                      j.id,
                  })),
                  ...db.blocks.map((b, i) => ({
                    title: b.reason + " · " + (b.unit || b.category || "All"),
                    start: local(b.start).replace(" ", "T"),
                    end: local(b.end).replace(" ", "T"),
                    color: "#ac4130",
                    url: "/admin?tab=blocks&id=" + i,
                  })),
                  ...pending.map((r) => ({
                    title: "Review · " + r.id,
                    start: r.date,
                    end: add(r.date, 1),
                    color: "#505ca0",
                    url: "/admin?tab=reviews",
                  })),
                ]}
              />
            </div>
          )}
          {owner && ["orders", "invoices", "mail"].includes(tab) && (
            <SalesPanel db={db} input={input} today={today} />
          )}
          {tab === "online" && <WebOrders db={db} selected={input.id} />}
          {tab === "jobs" && (
            <>
              <form className="box" method="post" action="/manage">
                {hidden("job", job?.id)}
                <h2>{job ? "Manage " + job.id : "New reservation"}</h2>
                <p>
                  Choose specific trailers. Saving allocates inventory in the
                  demo. Editing a hold converts it to a confirmed reservation.
                </p>
                <div className="gridOps">
                  <label>
                    Event name
                    <input
                      name="name"
                      required
                      defaultValue={job?.name || job?.id}
                    />
                  </label>
                  <label>
                    Delivery ZIP
                    <input
                      required
                      name="zip"
                      pattern="[0-9]{5}"
                      defaultValue={job?.zip || "92505"}
                    />
                  </label>
                  {day(
                    "date",
                    "Start date",
                    job ? localDate(job.event.start) : date,
                  )}
                  {day(
                    "end",
                    "End date",
                    job ? localDate(job.event.end - 1) : date,
                  )}
                  {time(
                    "startTime",
                    "Event starts",
                    job ? local(job.event.start).slice(11) : "12:00",
                  )}
                  <label>
                    Delivery approval
                    <select name="approval" defaultValue={job?.reviewId}>
                      <option value="">Standard area</option>
                      {db.reviews
                        .filter((r) =>
                          ["Confirmed", "Custom price"].includes(r.status),
                        )
                        .map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.id} · {r.date} · {r.zip}
                          </option>
                        ))}
                    </select>
                  </label>
                </div>
                <fieldset>
                  <legend>Assign physical trailers</legend>
                  {db.units.map((u) => (
                    <label key={u.id}>
                      <input
                        type="checkbox"
                        name="units"
                        value={u.id}
                        defaultChecked={job?.units.some((a) => a.id === u.id)}
                      />{" "}
                      {u.id} · {u.category}
                    </label>
                  ))}
                </fieldset>
                <div className="actions">
                  <button className="primary">Save reservation</button>
                  {job && (
                    <Confirm
                      name="remove"
                      value="yes"
                      label="Cancel and release"
                    />
                  )}
                </div>
              </form>
              {list}
            </>
          )}
          {tab === "inventory" && (
            <>
              <form className="box" method="post" action="/manage">
                {hidden("unit", unit?.id)}
                <h2>{unit ? "Edit trailer" : "Add trailer"}</h2>
                <div className="gridOps">
                  <label>
                    Physical ID
                    <input
                      name="unit"
                      required
                      readOnly={!!unit}
                      defaultValue={unit?.id}
                      placeholder="SLR-107"
                    />
                  </label>
                  <label>
                    Category
                    <select name="category" defaultValue={unit?.category}>
                      {catalog.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  {number("clean", "Cleaning minutes", unit?.clean ?? 60)}
                  {number("turn", "Turnaround minutes", unit?.turn ?? 30)}
                  <label>
                    <input
                      name="active"
                      type="checkbox"
                      defaultChecked={unit?.active ?? true}
                    />{" "}
                    In service
                  </label>
                  <label>
                    <input
                      name="maintenance"
                      type="checkbox"
                      defaultChecked={unit?.maintenance}
                    />{" "}
                    Under maintenance
                  </label>
                </div>
                <label>
                  Internal notes
                  <textarea name="notes" defaultValue={unit?.notes} />
                </label>
                <button className="primary">Save trailer</button>
              </form>
              {db.units.map((u) => (
                <div className="opline" key={u.id}>
                  <div>
                    <b>
                      {u.id} ·{" "}
                      {catalog.find((c) => c.slug === u.category)?.name}
                    </b>
                    <br />
                    {!u.active
                      ? "Inactive"
                      : u.maintenance
                        ? "Maintenance"
                        : "In service"}{" "}
                    ·{" "}
                    {jobs
                      .filter((j) => j.units.some((a) => a.id === u.id))
                      .map((j) => localDate(j.delivery.start))
                      .join(", ") || "No assignments"}
                  </div>
                  {link("inventory", "Edit", u.id)}
                </div>
              ))}
            </>
          )}
          {tab === "blocks" && (
            <>
              <form className="box" method="post" action="/manage">
                {hidden("block", block ? String(idx) : "")}
                <h2>{block ? "Edit restriction" : "Block availability"}</h2>
                <p>
                  End is exclusive. For a full day, end at midnight the next
                  day. Changes apply to the whole repeating series.
                </p>
                <div className="gridOps">
                  <label>
                    Applies to
                    <select
                      name="scope"
                      defaultValue={
                        block?.unit
                          ? "unit:" + block.unit
                          : block?.category
                            ? "type:" + block.category
                            : ""
                      }
                    >
                      <option value="">Entire business</option>
                      {catalog.map((c) => (
                        <option key={c.slug} value={"type:" + c.slug}>
                          {c.name}
                        </option>
                      ))}
                      {db.units.map((u) => (
                        <option key={u.id} value={"unit:" + u.id}>
                          {u.id}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Private reason
                    <input
                      required
                      name="reason"
                      defaultValue={block?.reason}
                      placeholder="Maintenance, vacation…"
                    />
                  </label>
                  {day(
                    "date",
                    "Start date",
                    block ? localDate(block.start) : date,
                  )}
                  {time(
                    "from",
                    "Start time",
                    block ? local(block.start).slice(11) : "00:00",
                  )}
                  {day(
                    "end",
                    "End date",
                    block ? localDate(block.end) : add(date, 1),
                  )}
                  {time(
                    "to",
                    "End time",
                    block ? local(block.end).slice(11) : "00:00",
                  )}
                  {number(
                    "weeks",
                    "Weekly occurrences",
                    block?.series
                      ? db.blocks.filter((b) => b.series === block.series)
                          .length
                      : 1,
                  )}
                </div>
                <div className="actions">
                  <button className="primary">Save restriction</button>
                  {block && (
                    <Confirm
                      name="remove"
                      value="yes"
                      label="Remove restriction"
                    />
                  )}
                </div>
              </form>
              {db.blocks.map((b, i) => (
                <div key={i} className="opline">
                  <div>
                    <b>
                      {b.reason} · {b.unit || b.category || "All"}
                    </b>
                    <br />
                    {local(b.start)} → {local(b.end)}
                  </div>
                  {link("blocks", "Edit", String(i))}
                </div>
              ))}
            </>
          )}
          {tab === "capacity" && (
            <>
              <form method="get" className="box">
                <input type="hidden" name="tab" value="capacity" />
                <div className="gridOps">
                  <label>
                    Schedule
                    <select name="mode" defaultValue={scope}>
                      <option value="base">Global defaults</option>
                      <option value="weekday">Every weekday selected</option>
                      <option value="date">Specific date</option>
                    </select>
                  </label>
                  <label>
                    Weekday
                    <select name="week" defaultValue={week}>
                      {weekdays.map((w, i) => (
                        <option key={w} value={i}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </label>
                  {day("date", "Specific date", date)}
                  <button>Load schedule</button>
                </div>
              </form>
              <form method="post" action="/manage" className="box">
                {hidden("capacity")}
                <input type="hidden" name="mode" value={scope} />
                <input type="hidden" name="weekday" value={week} />
                <input type="hidden" name="date" value={date} />
                <h2>
                  {scope === "base"
                    ? "Global defaults"
                    : scope === "date"
                      ? date
                      : "Every " + weekdays[week]}
                </h2>
                <p>
                  Enter unlimited for no job cap. Blank overrides inherit
                  defaults. Set both hours together. Midnight closing is 24:00.
                </p>
                <div className="gridOps">
                  {(Object.keys(fields) as (keyof typeof fields)[]).map((k) =>
                    k === "jobs" ? (
                      <label key={k}>
                        Jobs per day
                        <input
                          name="jobs"
                          defaultValue={
                            values.jobs === null ? "unlimited" : values.jobs
                          }
                        />
                      </label>
                    ) : (
                      number(k, fields[k], values[k])
                    ),
                  )}
                  <label>
                    Open
                    <input
                      name="open"
                      defaultValue={values.open}
                      placeholder="07:00"
                    />
                  </label>
                  <label>
                    Close
                    <input
                      name="close"
                      defaultValue={values.close}
                      placeholder="24:00"
                    />
                  </label>
                </div>
                <div className="actions">
                  <button className="primary">Save capacity</button>
                  {scope !== "base" && (
                    <Confirm
                      label="Remove override"
                      name="remove"
                      value="yes"
                    />
                  )}
                </div>
              </form>
              <div className="actions">
                {Object.keys(s.weekly).map((k) => (
                  <a
                    key={k}
                    href={"/admin?tab=capacity&mode=weekday&week=" + k}
                  >
                    {weekdays[+k]}
                  </a>
                ))}
                {Object.keys(s.overrides).map((d) => (
                  <a key={d} href={"/admin?tab=capacity&mode=date&date=" + d}>
                    {d}
                  </a>
                ))}
              </div>
              <form method="post" className="box" action="/manage">
                {hidden("timing")}
                <h2>Delivery and pickup</h2>
                <div className="gridOps">
                  {number("notice", "Booking notice (minutes)", s.notice)}
                  {number(
                    "arrival",
                    "Arrival lead (minutes)",
                    s.arrivalLeadMinutes,
                  )}
                  {number("setup", "Setup (minutes)", s.setup)}
                  {number("collection", "Collection (minutes)", s.collection)}
                  {time(
                    "pickup",
                    "Next-day pickup",
                    s.provisionalPickup || "07:00",
                  )}
                </div>
                <button>Save timing</button>
              </form>
            </>
          )}
          {tab === "rates" && (
            <form className="box" method="post" action="/manage">
              {hidden("rates")}
              <h2>Delivery pricing</h2>
              <p>
                Demo rates in dollars. Trips over 100 miles from Riverside
                always need approval. The base fee applies to every method.
              </p>
              <div className="gridOps">
                <label>
                  Pricing method
                  <select name="formula" defaultValue={db.rates.deliveryMode}>
                    <option value="mileage">Mileage beyond 20 miles</option>
                    <option value="flat">Flat rate</option>
                    <option value="zone">ZIP zone</option>
                    <option value="tier">Distance tier</option>
                  </select>
                </label>
                {number(
                  "legs",
                  "Mileage multiplier (1–8)",
                  db.rates.tripMultiplier,
                )}
                {(
                  [
                    "base",
                    "flat",
                    "perMile",
                    "cleaning",
                    "generator",
                    "attendant",
                  ] as const
                ).map((k, i) => (
                  <label key={k}>
                    {
                      [
                        "Base fee",
                        "Flat rate",
                        "Per excess mile",
                        "Cleaning per trailer",
                        "Generator",
                        "Attendant",
                      ][i]
                    }{" "}
                    ($)
                    <input
                      required
                      type="number"
                      name={k}
                      min="0"
                      step="0.01"
                      defaultValue={db.rates[k] / 100}
                    />
                  </label>
                ))}
              </div>
              <details>
                <summary>Zone and distance fees</summary>
                <div className="gridOps">
                  {db.rates.zones.map((row, i) => (
                    <label key={row.prefix}>
                      ZIP prefix {row.prefix} ·{" "}
                      {row.miles > 100 ? "Review only" : row.miles + " miles"}
                      <input
                        type="number"
                        required
                        min="0"
                        step="0.01"
                        name={"zone" + i}
                        defaultValue={row.fee / 100}
                      />
                    </label>
                  ))}
                  {db.rates.tiers.map((row, i) => (
                    <label key={i}>
                      Up to {Math.min(100, row.through)} miles
                      <input
                        name={"tier" + i}
                        type="number"
                        required
                        min="0"
                        step="0.01"
                        defaultValue={row.fee / 100}
                      />
                    </label>
                  ))}
                </div>
              </details>
              <button className="primary">Save pricing</button>
            </form>
          )}
          {tab === "reviews" && (
            <>
              <p>
                Over 100 miles from Riverside or unknown distance. Confirming
                service never reserves a trailer. A custom price is the entire
                negotiated order total.
              </p>
              {[...db.reviews].reverse().map((r) => (
                <form key={r.id} className="box" method="post" action="/manage">
                  {hidden("decision", r.id)}
                  <h2>
                    {r.name} · {r.status}
                  </h2>
                  <b>
                    {r.id} · {r.zip} · {r.miles ?? "Unknown"} miles · {r.date}
                  </b>
                  <p className="whitespace-pre-line">
                    {r.email}
                    <br />
                    {r.details}
                  </p>
                  <div className="gridOps">
                    <label>
                      Decision
                      <select required name="decision" defaultValue={r.status}>
                        <option value="Pending" disabled>
                          Choose decision
                        </option>
                        <option value="Confirmed">Confirm delivery</option>
                        <option value="Denied">Deny delivery</option>
                        <option>Custom price</option>
                      </select>
                    </label>
                    <label>
                      Custom total ($)
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        name="price"
                        defaultValue={r.price ? r.price / 100 : ""}
                      />
                    </label>
                  </div>
                  <label>
                    Reply to customer
                    <textarea required name="reply" defaultValue={r.reply} />
                  </label>
                  <Confirm name="save" value="1" label="Save decision" />
                  {r.price && <p>{money(r.price)}</p>}
                </form>
              ))}
            </>
          )}
          {tab === "editor" && (
            <Editor
              db={db}
              owner={owner}
              preview={(await cookies()).get("sunsetPreview")?.value === "1"}
            />
          )}
        </div>
      </div>
    </section>
  );
}
