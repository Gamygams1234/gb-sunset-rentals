import { render } from "@react-email/render";
import type { DB } from "../../lib/admin/data";
import { remaining, type Order } from "../../lib/sales/service";
import { money } from "../../lib/rentals/pricing";
import { add, local } from "../../lib/rentals/time";
import { questions } from "../../lib/rentals/request";
import { catalog } from "../../lib/business";
import { Confirm } from "./widgets";
import { Paper } from "../offer/document";
import { Copy, PaymentModal } from "../offer/actions";
import { headers } from "next/headers";
type Props = { db: DB; input: Record<string, string>; today: string };
function Editor({ db, input, today, o }: { o?: Order } & Props) {
  const copy = !!input.copy,
    source = copy ? db.orders.find((x) => x.id === input.copy) : o;
  const customers = [
    ...new Map(
      [...db.bookings, ...db.orders].map((b) => [b.customer.email, b.customer]),
    ).values(),
  ];
  const selected = customers.find((c) => c.email === input.customer);
  const f: Record<string, string> = {
    date: add(today, 14),
    until: add(today, 7),
    startTime: "18:00",
    guests: "100",
    deposit: "30",
    zip: "92505",
    ...(input.demo
      ? {
          name: "Jamie Rivera",
          email: "jamie@example.com",
          phone: "9515550123",
          street: "123 Sample Lane",
          city: "Riverside",
          kind: "percent",
          discount: "10",
          reason: "Returning customer",
          note: "We will set up before your guests arrive.",
        }
      : {}),
    ...source?.customer,
    ...source?.fields,
    ...selected,
  };
  if (copy) {
    f.until = add(today, 7);
    f.deadline = "";
    f.review = "";
  }
  function field(name: string, label: string, type = "text", required = false) {
    return (
      <label key={name}>
        {label}
        <input
          name={name}
          type={type}
          defaultValue={f[name]}
          required={required}
          min={type === "number" ? 0 : undefined}
          step={type === "number" ? ".01" : undefined}
        />
      </label>
    );
  }
  function options(name: string, label: string, items: readonly string[]) {
    return (
      <label>
        {label}
        <select name={name} defaultValue={f[name]}>
          {items.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <>
      {!source && (
        <div className="box">
          <div className="actions">
            <a href="?tab=orders&new=1&demo=1">Fill with sample details</a>
            {customers.length > 0 && (
              <form>
                <input type="hidden" name="tab" value="orders" />
                <input type="hidden" name="new" value="1" />
                <label>
                  Existing customer
                  <select name="customer">
                    {customers.map((c) => (
                      <option key={c.email} value={c.email}>
                        {c.name} · {c.email}
                      </option>
                    ))}
                  </select>
                </label>
                <button>Use customer</button>
              </form>
            )}
          </div>
        </div>
      )}
      <form action="/sales" method="post">
        <input type="hidden" name="rev" value={db.revision} />
        <input type="hidden" name="id" value={o?.id || ""} />
        <div className="box">
          <h2>1 · Customer and event</h2>
          <div className="gridOps">
            {field("name", "Customer name", "text", true)}
            {field("email", "Email", "email", true)}
            {field("phone", "Phone", "tel", true)}
            {field("street", "Delivery street", "text", true)}
            {field("city", "City in California", "text", true)}
            {field("zip", "Delivery ZIP", "text", true)}
            {options("event", "Event", questions.event)}
            {field("guests", "Guests", "number", true)}
            {field("date", "Event date", "date", true)}
            {field("end", "Last day if multi-day", "date")}
            {field("startTime", "Event start · PT", "time", true)}
            {options("extra", "Extra service", questions.extra.slice(0, -1))}
            {field(
              "lead",
              "Setup arrival · minutes before start (default 180)",
              "number",
            )}
            {field("pickup", "Next-day pickup · PT (default 07:00)", "time")}
          </div>
          <label>
            Representative approval for distant or unknown routes
            <select name="review" defaultValue={f.review}>
              <option value="">Local delivery</option>
              {db.reviews
                .filter((r) => ["Confirmed", "Custom price"].includes(r.status))
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.email} · {r.date} · {r.zip} {r.price && money(r.price)}
                  </option>
                ))}
            </select>
          </label>
        </div>
        <div className="box">
          <h2>2 · Trailers and services</h2>
          <p>
            Choose exact units. Availability is checked when issuing a link and
            again before booking.
          </p>
          <div className="gridOps">
            {db.units.map((u) => (
              <label key={u.id}>
                <input
                  type="checkbox"
                  name="unit"
                  value={u.id}
                  disabled={!u.active || u.maintenance}
                  defaultChecked={
                    source?.units.includes(u.id) ??
                    (!!input.demo && u.id === "SLR-101")
                  }
                />{" "}
                {u.id} · {catalog.find((c) => c.slug === u.category)?.name}
              </label>
            ))}
          </div>
          <p>
            Enter a replacement line total in dollars or leave it blank for
            standard rates. Enter 0 to waive a charge.
          </p>
          <div className="gridOps">
            {catalog.map((c) => field(c.slug, c.name + " total", "number"))}
            {field("freight", "Delivery", "number")}
            {field("clean", "Cleaning", "number")}
          </div>
          <details open={!!f.item0}>
            <summary>Custom invoice items</summary>
            {Array.from({ length: 6 }, (_, i) => (
              <div className="gridOps" key={i}>
                {field("item" + i, "Service " + (i + 1))}
                {field("cost" + i, "Price · $", "number")}
              </div>
            ))}
          </details>
        </div>
        <div className="box">
          <h2>3 · Pricing and terms</h2>
          <div className="gridOps">
            {options("kind", "Discount type", ["dollars", "percent"])}
            {field("discount", "Discount", "number")}
            {field(
              "package",
              "Final package total including tax · $",
              "number",
            )}
            {field("deposit", "Deposit %", "number", true)}
            {field("deadline", "Balance due (default 7 days before)", "date")}
            {field("until", "Quote valid through", "date", true)}
          </div>
          {field("reason", "Pricing reason · owner only", "text", true)}
          {[
            ["terms", "Custom payment terms"],
            ["note", "Customer message"],
            ["privateNote", "Private owner notes"],
          ].map(([k, label]) => (
            <label key={k}>
              {label}
              <textarea maxLength={600} name={k} defaultValue={f[k]} />
            </label>
          ))}
          <button className="primary" name="op" value="draft">
            Save draft and preview
          </button>
        </div>
      </form>
    </>
  );
}
export async function SalesPanel(props: Props) {
  const { db, input } = props;
  if (input.tab === "mail") {
    const m = db.outbox[Number(input.index || 0)],
      host = (await headers()).get("host");
    return (
      <>
        <p>Local previews only. No email leaves this computer.</p>
        {m && (
          <iframe
            title="Message preview"
            sandbox=""
            style={{ width: "100%", background: "white", height: 235 }}
            srcDoc={await render(
              <html>
                <body
                  style={{ padding: 18, fontFamily: "Arial", color: "#25211c" }}
                >
                  <strong style={{ color: "#b5420b" }}>
                    SUNSET LUXURY RENTALS
                  </strong>
                  <h2>{m.subject}</h2>
                  <p>{m.body}</p>
                  {m.link && (
                    <a href={"http://" + host + "/offer?token=" + m.link}>
                      Review rental
                    </a>
                  )}
                </body>
              </html>,
            )}
          />
        )}
        {db.outbox.map((x, i) => (
          <div className="box" key={i}>
            <a href={"?tab=mail&index=" + i}>{x.subject} ↗</a>
            <p>
              {x.to} · {local(x.at)} PT · Simulated
            </p>
          </div>
        ))}
      </>
    );
  }
  const o = db.orders.find((x) => x.id === input.id);
  if (input.new || input.copy || (o?.status === "Draft" && input.edit))
    return <Editor {...props} o={o} />;
  if (o) {
    const path = "/offer?token=" + o.token;
    const hidden = (
      <>
        <input type="hidden" name="rev" value={db.revision} />
        <input type="hidden" name="id" value={o.id} />
      </>
    );
    return (
      <>
        <div className="actions">
          <a href={"?tab=orders&copy=" + o.id}>Duplicate order</a>
          {o.status === "Draft" && (
            <a href={"?tab=orders&edit=1&id=" + o.id}>Edit draft</a>
          )}
        </div>
        <Paper order={o} />
        {o.status !== "Cancelled" && (
          <>
            <form action="/sales" method="post" className="box">
              {hidden}
              <h2>Private checkout</h2>
              {o.token ? (
                <>
                  <p>
                    Expires {local(o.expires)} PT ·{" "}
                    {o.held
                      ? "Held until " + local(o.held) + " PT"
                      : o.invoice
                        ? "Reserved"
                        : "No active hold"}
                  </p>
                  <div className="actions">
                    <a href={path} target="_blank" rel="noreferrer">
                      View as customer ↗
                    </a>
                    <Copy path={path} />
                    <button name="op" value="send">
                      Simulate email
                    </button>
                    <Confirm label="Revoke link" name="op" value="revoke" />
                  </div>
                </>
              ) : (
                <>
                  {!o.invoice && (
                    <label>
                      <input type="checkbox" name="hold" /> Hold trailers and
                      crew for {db.checkout.minutes} minutes
                    </label>
                  )}
                  <div className="actions">
                    <button className="primary" name="op" value="issue">
                      {o.invoice ? "Create payment link" : "Create quote link"}
                    </button>
                    {!o.invoice && (
                      <button name="op" value="pending">
                        Reserve pending deposit
                      </button>
                    )}
                    {o.status === "Expired" && (
                      <button name="op" value="revoke">
                        Return to draft
                      </button>
                    )}
                  </div>
                </>
              )}
            </form>
            {(o.invoice || o.token) && remaining(o) > 0 && (
              <PaymentModal>
                <form className="box" action="/sales" method="post">
                  {hidden}
                  <h2>Offline payment</h2>
                  <label>
                    Amount received · $
                    <input
                      type="number"
                      name="amount"
                      required
                      step=".01"
                      min=".01"
                      max={remaining(o) / 100}
                    />
                  </label>
                  <label>
                    <input type="checkbox" required name="accept" /> Customer
                    accepted the terms and payment was received.
                  </label>
                  <button className="primary" name="op" value="offline">
                    Record payment
                  </button>
                </form>
              </PaymentModal>
            )}
            {o.invoice && (
              <form className="box" action="/sales" method="post">
                {hidden}
                <label>
                  Service status
                  <select name="stage" defaultValue={o.stage}>
                    {["Scheduled", "Delivered", "Completed"].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <button name="op" value="stage">
                  Update service
                </button>
              </form>
            )}
          </>
        )}
        <div className="box">
          <h2>Owner only</h2>
          <p>{o.privateNote}</p>
          {o.audit.map((a, i) => (
            <p key={i}>{a}</p>
          ))}
        </div>
      </>
    );
  }
  const rows = db.orders
    .filter(
      (x) =>
        (input.tab === "invoices" ? x.invoice : !x.web) &&
        (!input.open || (remaining(x) > 0 && x.status !== "Cancelled")) &&
        [
          x.id,
          x.invoice,
          x.customer.name,
          x.customer.email,
          x.status,
          x.stage,
          x.cart.date,
        ]
          .join(" ")
          .toLowerCase()
          .includes((input.q || "").toLowerCase()),
    )
    .sort((a, b) =>
      input.sort === "balance"
        ? remaining(b) - remaining(a)
        : b.created - a.created,
    );
  return (
    <>
      <div className="actions">
        <a href="?tab=orders&new=1">New custom order</a>
      </div>
      <form className="box">
        <input type="hidden" name="tab" value={input.tab} />
        <div className="gridOps">
          <label>
            Find customer, status or number
            <input name="q" defaultValue={input.q} />
          </label>
          <label>
            Sort by
            <select name="sort" defaultValue={input.sort}>
              <option>Newest</option>
              <option value="balance">Highest balance</option>
            </select>
          </label>
        </div>
        <label>
          <input name="open" type="checkbox" defaultChecked={!!input.open} />{" "}
          Outstanding only
        </label>
        <button>Search records</button>
      </form>
      {!rows.length && (
        <p>
          No matching records. Create a sample order to preview the customer
          experience.
        </p>
      )}
      {rows.map((x) => (
        <div className="box" key={x.id}>
          <div className="actions">
            <a href={"?tab=" + input.tab + "&id=" + x.id}>
              {x.invoice || x.id} ↗
            </a>
            <strong>{x.customer.name}</strong>
          </div>
          <p>
            {x.cart.date} · {x.status} {x.stage} · {money(remaining(x))}{" "}
            outstanding
          </p>
        </div>
      ))}
    </>
  );
}
