import { Progress } from "../progress";
import Link from "next/link";
import { cookies } from "next/headers";
import { readDB } from "../../lib/admin/data";
import { Summary } from "../checkout/summary";
import "../checkout/checkout.css";
export const metadata = { title: "Reservation confirmation" };
export default async function Confirmation({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams,
    jar = await cookies();
  const b = readDB().bookings.find(
    (b) => b.id === id && jar.get("slr-" + b.id)?.value === b.token,
  );
  return (
    <section className="wrap checkout receipt">
      <div className="kicker">Demo reservation</div>
      {b?.status === "Confirmed" ? (
        <>
          <Progress step={3} />
          <h1>Reservation confirmed</h1>
          <p>
            Your simulated booking is on the schedule. No real payment was taken
            or email sent.
          </p>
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
                We’ll set up before your guests arrive. Your trailer is reserved
                for the entire rental day.
              </p>
              <Link href="/faq">Read setup FAQs →</Link>
            </aside>
          </div>
        </>
      ) : (
        <>
          <h1>Confirmation unavailable</h1>
          <p>
            {b?.status === "Cancelled"
              ? "This reservation was cancelled."
              : "Check your booking status in the original browser."}
          </p>
        </>
      )}
      <Link href="/availability">Return to availability</Link>
    </section>
  );
}
