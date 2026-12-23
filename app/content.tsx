import { site } from "../lib/admin/data";
import Link from "next/link";
import {
  catalog,
  posts,
  business,
  amenities,
  type Category,
} from "../lib/business";
export async function Photo({ item }: { item: Category }) {
  const photo = (await site()).photos[item.slug];
  if (photo?.url)
    return (
      <div
        role="img"
        aria-label={photo.alt}
        className="photo"
        style={{
          backgroundImage: "url(" + photo.url + ")",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
    );
  return item.image ? (
    <div
      role="img"
      aria-label={item.name + " restroom trailer"}
      className="photo"
      style={{ backgroundImage: "url(" + item.image + ")" }}
    />
  ) : (
    <div className="photo grid place-items-center">Photo pending</div>
  );
}
export function Cards({ featured = false, query = "" }) {
  return (
    <>
      <div className="cards">
        {catalog.slice(0, featured ? 3 : 4).map((c) => (
          <Link
            className="card"
            key={c.slug}
            href={"/trailers/" + c.slug + query}
          >
            <Photo item={c} />
            <div className="p-6">
              <h3>
                {c.name} <span className="float-right">↗</span>
              </h3>
              {c.guests ? "Up to " + c.guests + " guests" : "Demo category"}
              <p>
                {c.cents
                  ? "From $" + (c.cents / 100).toLocaleString("en-US")
                  : "Pricing pending"}
              </p>
            </div>
          </Link>
        ))}
      </div>
      <small>
        Reference rates and capacities only. Confirm details before booking.
      </small>
    </>
  );
}
export async function FAQ() {
  return (await site()).faq.map(({ question: q, answer: a }) => (
    <details key={q}>
      <summary>{q}</summary>
      <p>{a}</p>
    </details>
  ));
}
export async function Areas() {
  return (
    <>
      <p>
        Based in {business.base}, we deliver throughout Southern California.
      </p>
      <ul className="flex flex-wrap gap-6 font-bold">
        {(await site()).areas.split(",").map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </>
  );
}
export function Articles() {
  return posts.map(([slug, title]) => (
    <Link className="row" key={slug} href={"/blog/" + slug}>
      {title} ↗
    </Link>
  ));
}
export function Amenities() {
  return <p>{amenities.join(" • ")}</p>;
}
