import { readDB } from "../../lib/admin/data";
import { payable, remaining } from "../../lib/sales/service";
import { money } from "../../lib/rentals/pricing";
import { Paper } from "./document";
import "../admin/ops.css";
export const metadata = {
  title: "Private rental offer",
  referrer: "strict-origin" as const,
  robots: { index: false, follow: false },
};
export default async function Offer({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const p = await searchParams,
    now = new Date().getTime(),
    o = readDB(now).orders.find(
      (x) => !!p.token && x.token === p.token && x.expires > now,
    );
  if (!o)
    return (
      <section className="wrap ops">
        <h1>Link unavailable</h1>Ask our team for a new private link.
      </section>
    );
  return (
    <section className="wrap ops" style={{ maxWidth: 800 }}>
      <h1>{o.invoice ? "Your invoice" : "Your rental offer"}</h1>
      {p.error && (
        <p role="alert">
          Payment was not recorded. Contact us to check the rental.
        </p>
      )}
      {p.success && o.invoice && (
        <p role="status">Reservation confirmed · simulated payment recorded.</p>
      )}
      <Paper order={o} />
      {(!o.invoice || remaining(o) > 0) && (
        <form className="box" method="post" action="/sales">
          <input type="hidden" name="token" value={o.token} />
          <input type="hidden" name="expected" value={payable(o, now)} />
          <input type="hidden" name="count" value={o.receipts.length} />
          <p>
            Demo only. No money will be collected. Availability is checked
            before confirmation.
          </p>
          <label>
            <input type="checkbox" name="accept" required /> I accept the rental
            and payment terms above.
          </label>
          <button className="primary" name="op" value="pay">
            Simulate payment · {money(payable(o, now))}
          </button>
        </form>
      )}
    </section>
  );
}
