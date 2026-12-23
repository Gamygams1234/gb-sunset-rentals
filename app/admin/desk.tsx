import { directory, stages, totals } from "../../lib/admin/desk";
import type { DB } from "../../lib/admin/data";
import { money } from "../../lib/rentals/pricing";
import { remaining } from "../../lib/sales/service";
import { local } from "../../lib/rentals/time";
import { Drawer } from "./drawer";
export function Dashboard({ db }: { db: DB }) {
  const t = totals(db);
  return (
    <>
      <div className="metrics summaryTiles">
        {[
          [money(t.collected), "Collected", "invoices"],
          [money(t.open), "Outstanding", "invoices&open=on"],
          [
            String(
              db.bookings.filter(
                (b) =>
                  b.status === "Confirmed" &&
                  b.assignment.pickup.end > new Date().getTime(),
              ).length,
            ),
            "Upcoming rentals",
            "calendar",
          ],
          [String(t.leads), "Open leads", "contacts&group=Leads"],
        ].map(([value, title, tab]) => (
          <a href={"?tab=" + tab} key={title}>
            <span>{title}</span>
            <b>{value}</b>
          </a>
        ))}
      </div>
      {!db.sampleLoaded && (
        <form action="/manage" method="post" className="box">
          <input type="hidden" name="rev" value={db.revision} />
          <strong>Prepare a walkthrough</strong>
          <p>
            Add four fictional reservations, a quote and a delivery inquiry. The
            reservations use available dates in this demo fleet.
          </p>
          <button name="op" value="samples">
            Load sample rentals
          </button>
        </form>
      )}
      <div className="actions">
        <a href="?tab=orders&new=1">+ New custom order</a>
        <a href="?tab=contacts">View contacts</a>
        <a href="?tab=invoices&open=on">Review balances</a>
      </div>
    </>
  );
}
export function Contacts({
  db,
  input,
  today,
}: {
  db: DB;
  input: Record<string, string>;
  today: string;
}) {
  const rows = directory(db).filter(
    (p) =>
      (!input.group ||
        (input.group === "Leads"
          ? !p.customer && p.follow.stage !== "Closed"
          : input.group === "Customers"
            ? p.customer
            : !!p.follow.next &&
              p.follow.next <= today &&
              p.follow.stage !== "Closed")) &&
      [p.name, p.email, p.phone, p.follow.stage]
        .join(" ")
        .toLowerCase()
        .includes((input.q || "").toLowerCase()),
  );
  return (
    <>
      <form className="box">
        <input type="hidden" name="tab" value="contacts" />
        <div className="gridOps">
          <label>
            Find a contact
            <input
              name="q"
              defaultValue={input.q}
              placeholder="Name, phone, email or stage"
            />
          </label>
          <label>
            Show
            <select name="group" defaultValue={input.group}>
              <option value="">All contacts</option>
              <option>Customers</option>
              <option>Leads</option>
              <option>Follow-ups due</option>
            </select>
          </label>
        </div>
        <button>Filter contacts</button>
      </form>
      <p>{rows.length} contacts · Grouped by email</p>
      {rows.map((p) => (
        <div className="opline contactRow" key={p.email}>
          <div>
            <strong>{p.name}</strong>
            <br />
            {p.email}
          </div>
          <div>
            <span className="tag">{p.customer ? "Customer" : "Lead"}</span>{" "}
            {p.follow.stage}
            {p.follow.next && <div>Follow up · {p.follow.next}</div>}
          </div>
          <Drawer title={p.name} label="View profile">
            <p>
              {p.email}
              <br />
              {p.phone}
            </p>
            {db.inquiries
              ?.filter((c) => c.email.toLowerCase() === p.email)
              .map((c, i) => (
                <div className="box" key={i}>
                  <b>Inquiry · {local(c.at)} PT</b>
                  <p style={{ whiteSpace: "pre-line" }}>{c.message}</p>
                </div>
              ))}
            {p.orders.map((o) => (
              <div className="box" key={o.id}>
                <b>
                  {o.cart.event} · {o.cart.date}
                </b>
                <p>
                  {o.status} · {money(o.bill.amount)}
                  {o.invoice &&
                    o.status !== "Cancelled" &&
                    " · " + money(remaining(o)) + " outstanding"}
                </p>
                <a
                  href={
                    "?tab=" +
                    (o.invoice ? "invoices" : "orders") +
                    "&id=" +
                    o.id
                  }
                >
                  {o.invoice || o.id} ↗
                </a>
              </div>
            ))}
            {p.bookings
              .filter((b) => !b.confirmed)
              .map((b) => (
                <p key={b.id}>
                  <a href={"?tab=online&id=" + b.id}>
                    {b.status} · {b.cart.date} ↗
                  </a>
                </p>
              ))}
            {p.reviews.map((r) => (
              <p key={r.id}>
                <a href={"?tab=reviews&id=" + r.id}>
                  Delivery review · {r.status} · {r.date} ↗
                </a>
              </p>
            ))}
            <form method="post" action="/manage">
              <input type="hidden" name="rev" value={db.revision} />
              <input type="hidden" name="tab" value="contacts" />
              <input type="hidden" name="email" value={p.email} />
              <label>
                Contact stage
                <select name="stage" defaultValue={p.follow.stage}>
                  {stages.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Follow-up date
                <input type="date" name="next" defaultValue={p.follow.next} />
              </label>
              <label>
                Private notes
                <textarea
                  name="note"
                  rows={4}
                  maxLength={600}
                  defaultValue={p.follow.note}
                />
              </label>
              <button className="primary" name="op" value="followup">
                Save follow-up
              </button>
            </form>
          </Drawer>
        </div>
      ))}
    </>
  );
}
export function QuickBooking({ db, id }: { db: DB; id: string }) {
  const b = db.bookings.find((b) => b.id === id);
  if (!b) return null;
  return (
    <Drawer title={b.customer.name} label="Quick view">
      <p>
        {b.cart.event} · {b.cart.guests} guests
        <br />
        {b.customer.phone} · {b.customer.email}
      </p>
      <div className="box">
        <strong>
          {b.status} · {b.payment}
        </strong>
        <p>
          Arrival · {local(b.assignment.delivery.start)} PT
          <br />
          {b.customer.street}, {b.customer.city} {b.customer.zip}
          <br />
          {b.assignment.units.map((u) => u.id).join(", ")}
        </p>
        <strong>
          {money(b.paid)} received of {money(b.bill.amount)}
        </strong>
      </div>
      <div className="actions">
        <a href={"?tab=online&id=" + id}>Manage booking</a>
        {b.confirmed && <a href={"?tab=invoices&id=" + id}>View invoice</a>}
      </div>
    </Drawer>
  );
}
