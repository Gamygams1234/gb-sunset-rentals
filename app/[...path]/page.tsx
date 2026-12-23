import { site } from "../../lib/admin/data";
import { delivery } from "../../lib/rentals/pricing";
import Link from "next/link";
import { notFound } from "next/navigation";
import { catalog, posts, policy } from "../../lib/business";
import { today } from "../../lib/forms";
import {
  parse,
  params as encode,
  describe,
  type RequestData,
} from "../../lib/rentals/request";
import { Cards, FAQ, Areas, Articles, Amenities, Photo } from "../content";
import { Inquiry } from "../interactive";
type Props = {
  params: Promise<{ path: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
const titles: Record<string, string> = {
  trailers: "Our restroom trailers",

  quote: "Request a quote",
  contact: "Contact us",
  about: "About Sunset Luxury Rentals",
  faq: "Frequently asked questions",
  "service-areas": "Service areas",
  blog: "Event planning journal",
  terms: "Rental terms",
  privacy: "Privacy policy",
};
function resolvePage(path: string[]) {
  const key = path.join("/");
  const item = catalog.find((c) => key === "trailers/" + c.slug);
  const post = posts.find((p) => key === "blog/" + p[0]);
  const title = item
    ? item.name + " restroom trailer"
    : (post?.[1] ?? (Object.hasOwn(titles, key) ? titles[key] : undefined));
  if (!title) notFound();
  return { title, item, post, key };
}
export async function generateMetadata({ params }: Props) {
  return { title: resolvePage((await params).path).title };
}
export default async function Page({ params, searchParams }: Props) {
  const { title, item, post, key } = resolvePage((await params).path);
  const input = await searchParams;
  const parsed = parse(input, today());
  const q =
    input.date && parsed.success ? (parsed.data as RequestData) : undefined;
  const query = q ? "?" + encode(q) : "";
  const selection = catalog.find((c) => c.slug === input.trailer);
  const details = [selection?.name, q ? describe(q) : ""]
    .filter(Boolean)
    .join("\n");
  const quote =
    "/quote" +
    query +
    (item ? (query ? "&" : "?") + "trailer=" + item.slug : "");
  return (
    <section className="wrap inner">
      <Link href={item ? "/trailers" + query : post ? "/blog" : "/"}>
        ← {item ? "All trailers" : post ? "Journal" : "Home"}
      </Link>
      <h1>{title}</h1>
      {item && (
        <div className="detail">
          <Photo item={item} />
          <div>
            <p>{(await site()).descriptions[item.slug]}</p>
            {item.guests && (
              <>
                <h3>From ${item.cents! / 100}</h3>
                <p>
                  Up to {item.guests} guests · 8 × {item.length} ft
                </p>
                <Amenities />
              </>
            )}
            <p>
              {item.setup ??
                "Confirm site clearance and utilities with the team."}{" "}
              {item.access ?? "Accessibility details pending confirmation."}
            </p>
            <small>Demo listing · Verify specifications and pricing.</small>
          </div>
        </div>
      )}
      {post && (
        <p>
          Placeholder article · Lorem ipsum dolor sit amet, consectetur
          adipiscing elit. Sed vitae ligula a justo feugiat tincidunt. Donec
          tincidunt nibh et massa fermentum, a luctus libero tempor.
        </p>
      )}
      {(item || key === "trailers") && (
        <div className="my-6 underline">
          <Link
            href={
              "/availability" +
              (query || (item ? "?category=" + item.slug : ""))
            }
          >
            {query ? "Return to availability" : "Check availability"}
          </Link>
        </div>
      )}
      {key === "trailers" && (
        <>
          <Link className="btn mb-6" href={"/finder" + query}>
            Find Your Perfect Trailer →
          </Link>
          <Cards query={query} />
        </>
      )}{" "}
      {key === "faq" && <FAQ />}
      {key === "blog" && <Articles />}
      {key === "about" && (
        <p>
          Sunset Luxury Rentals provides private, air-conditioned restroom
          trailers for weddings, parties and corporate events. Our team handles
          delivery, setup and pickup.
        </p>
      )}
      {["about", "service-areas"].includes(key) && <Areas />}
      {key === "privacy" && (
        <p>
          Placeholder policy for the demo. Use fictional details. The event date
          and ZIP appear in URLs and may remain in browser history and server
          logs. Forms do not send email.
        </p>
      )}
      {key === "terms" && (
        <p>
          {policy} Full rental terms pending approval. Only simulated
          reservations are available.
        </p>
      )}
      {["quote", "contact"].includes(key) ? (
        key === "quote" && q?.zip && !delivery(q.zip) ? (
          <Link className="btn" href={"/review" + query}>
            Speak with a representative →
          </Link>
        ) : (
          <>
            <p>{(await site()).contact}</p>
            <Inquiry key={details} details={details} />
          </>
        )
      ) : (
        <Link className="btn mt-10" href={quote}>
          Request a quote ↗
        </Link>
      )}
    </section>
  );
}
