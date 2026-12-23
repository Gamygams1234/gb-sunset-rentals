import { readDB } from "../../lib/admin/data";
import { parse, type RequestData, describe } from "../../lib/rentals/request";
import { today } from "../../lib/forms";
import { delivery, money } from "../../lib/rentals/pricing";
import Link from "next/link";
export default async function Review({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const input = await searchParams;
  const result = parse(input, today());
  const q = result.data as RequestData | undefined;
  const record =
    input.token && readDB().reviews.find((r) => r.token === input.token);
  return (
    <section className="wrap inner">
      <Link href="/availability">← Availability</Link>
      <h1>Delivery review</h1>
      {record ? (
        <>
          <h3>{record.status}</h3>
          <p>
            Reference {record.id} · {record.date} · ZIP {record.zip}
          </p>
          {record.price !== undefined && (
            <h3>Custom order total · {money(record.price)}</h3>
          )}
          <p>
            {record.reply ||
              "A representative needs to review your location. Save this private link and refresh it to see the decision."}
          </p>
          <small>
            This demo decision covers delivery only. No reservation or payment
            has been made.
          </small>
        </>
      ) : q && q.zip && !delivery(q.zip) && !input.token ? (
        <>
          <p>
            Trips over 100 miles from Riverside require a representative. We
            also review locations without a mileage estimate.
          </p>
          <p className="whitespace-pre-line">{describe(q)}</p>
          <form className="inquiry" method="post" action="/manage">
            <input type="hidden" name="op" value="request" />
            {Object.entries(q).map(([k, v]) => (
              <input type="hidden" name={k} value={v} key={k} />
            ))}
            <label>
              Name
              <input name="name" required maxLength={80} />
            </label>
            <label>
              Email
              <input name="email" type="email" required />
            </label>
            <label>
              Delivery details
              <textarea name="notes" maxLength={500} />
            </label>
            <p>
              Use fictional information. This saves a request in the local demo.
              No email is sent.
            </p>
            <button className="btn">Submit demo request</button>
          </form>
        </>
      ) : (
        <p role="alert">{input.error || "This review link is unavailable."}</p>
      )}
    </section>
  );
}
