import { local } from "../../lib/rentals/time";
import { money } from "../../lib/rentals/pricing";
import { cartTitle } from "../../lib/rentals/recommend";
import { active } from "../../lib/rentals/checkout";
import type { DB } from "../../lib/admin/data";
import { Confirm } from "./widgets";
export function WebOrders({ db, selected }: { db: DB; selected?: string }) {
  const fields = (
    <>
      <input type="hidden" name="tab" value="online" />
      <input type="hidden" name="rev" value={db.revision} />
    </>
  );
  const orders = [...db.bookings]
    .reverse()
    .sort((a, b) => Number(b.id === selected) - Number(a.id === selected));
  return (
    <>
      <form method="post" action="/manage" className="box">
        {fields}
        <input type="hidden" name="op" value="checkoutSettings" />
        <h2>Checkout settings</h2>
        <div className="gridOps">
          <label>
            Booking mode
            <select name="mode" defaultValue={db.checkout.mode}>
              <option value="instant">Instant after simulated payment</option>
              <option value="request">Owner approval before payment</option>
            </select>
          </label>
          <label>
            Hold minutes
            <input
              type="number"
              min={1}
              max={1440}
              name="minutes"
              required
              defaultValue={db.checkout.minutes}
            />
          </label>
        </div>
        <button>Save checkout settings</button>
      </form>
      {!orders.length && (
        <p>No online bookings yet. Try a checkout with fictional details.</p>
      )}
      {orders.map((b) => (
        <div className="box" key={b.id}>
          <div className="kicker">
            {b.id} · {b.status}
          </div>
          <h2>
            {b.customer.name} · {b.cart.event}
          </h2>
          <p>
            {b.customer.email} · {b.customer.phone}
            <br />
            {b.customer.street}, {b.customer.city}, CA {b.customer.zip}
          </p>
          <strong>
            {cartTitle(b.cart)} · {b.cart.guests} guests
          </strong>
          <p>
            {b.cart.date} to {b.cart.end} · Starts {b.cart.startTime} PT
            <br />
            Delivery {local(b.assignment.delivery.start)} · Pickup{" "}
            {local(b.assignment.pickup.start)} PT
            <br />
            Units {b.assignment.units.map((a) => a.id).join(", ")} · Extras{" "}
            {b.cart.extra}
            <br />
            {b.customer.notes}
          </p>
          <div>
            {b.payment} · {money(b.paid)} simulated of {money(b.bill.amount)}
          </div>
          {b.status === "Confirmed" && b.bill.amount - b.paid > 0 && (
            <div>
              Balance {money(b.bill.amount - b.paid)} due {b.bill.deadline}
            </div>
          )}
          {active(b) && <p>Hold expires {local(b.expires)} PT</p>}
          {b.status === "Cancelled" && b.paid > 0 && (
            <p>Payment history retained. No refund simulated.</p>
          )}
          <details>
            <summary>Pricing and payment history</summary>
            {b.bill.lines.map((l) => (
              <p key={l.label}>
                {l.label} · {money(l.cents)}
              </p>
            ))}
            Attempts {b.attempts} · Created {local(b.created)} PT{" "}
            {b.confirmed && "· Confirmed " + local(b.confirmed) + " PT"}
          </details>
          <form method="post" action="/manage" className="actions">
            {fields}
            <input type="hidden" name="op" value="reservation" />
            <input type="hidden" name="id" value={b.id} />
            {b.status === "Pending approval" && (
              <button className="primary" name="decision" value="approve">
                Approve for payment
              </button>
            )}
            {active(b) && (
              <Confirm
                name="decision"
                value="decline"
                label="Decline and release"
              />
            )}
            {b.status === "Confirmed" && (
              <Confirm
                name="decision"
                value="cancel"
                label="Cancel reservation"
              />
            )}
          </form>
        </div>
      ))}
    </>
  );
}
