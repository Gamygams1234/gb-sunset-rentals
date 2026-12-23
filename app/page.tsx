import { site } from "../lib/admin/data";
import Link from "next/link";
import Image from "next/image";
import { Search } from "./interactive";
import { Cards, FAQ, Areas, Articles, Amenities } from "./content";
export default async function Home() {
  const web = await site();
  return (
    <>
      <div className="hero">
        <Image
          src={web.photos.hero.url || "/hero.png"}
          unoptimized={!!web.photos.hero.url}
          alt={web.photos.hero.alt}
          fill
          priority
          sizes="100vw"
        />
        <div className="wrap relative">
          <div className="kicker">Southern California</div>
          <h1>
            {web.headline}
            <br />
            <i style={{ color: web.color }}>{web.accentText}</i>
          </h1>
          <p>{web.subtitle}</p>
          <div className="heroLinks">
            <Link className="btn" href="/finder">
              Find your perfect trailer →
            </Link>
            <Link className="explore" href="#fleet">
              Explore our trailers ↓
            </Link>
          </div>
        </div>
      </div>
      <div className="wrap">
        <Search />
        <div className="perks">
          {[
            "Private, climate-controlled stalls",
            "Delivery included within 20 miles",
            "Setup and pickup included",
          ].map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
        <section id="fleet">
          <div className="kicker">Our fleet</div>
          <div className="heading">
            <h2>Restroom trailers</h2>
            <Link href="/trailers">View all trailers →</Link>
          </div>
          <Cards featured />
          <Amenities />
        </section>
        <section>
          <h2>How it works</h2>
          <div className="cards howSteps">
            {[
              "Choose a trailer",
              "Review your estimate",
              "Leave setup to us",
            ].map((x, i) => (
              <div key={x}>
                <h3>
                  {i + 1}. {x}
                </h3>
                <p>
                  {
                    [
                      "Compare layouts with your guest count and venue space in mind.",
                      "Check delivery costs and your deposit before you reserve.",
                      "Our team delivers, sets up and collects the trailer after your event.",
                    ][i]
                  }
                </p>
              </div>
            ))}
          </div>
          <Link className="btn" href="/quote">
            Request a quote ↗
          </Link>
        </section>
        <section>
          <h2>Service areas</h2>
          <Areas />
        </section>
        <section>
          <h2>Frequently asked questions</h2>
          <FAQ />
        </section>
        <section>
          <h2>Event planning journal</h2>
          <Articles />
        </section>
      </div>
    </>
  );
}
