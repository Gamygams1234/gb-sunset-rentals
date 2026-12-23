import { site } from "../lib/admin/data";
import { Theme } from "./theme";
import "@fontsource-variable/manrope";
import "@fortawesome/fontawesome-svg-core/styles.css";
import { config } from "@fortawesome/fontawesome-svg-core";
import "./style.css";
import Link from "next/link";
import { brand } from "../lib/brand";
import { business } from "../lib/business";
import { Button } from "./ui/button";
import { Menu } from "./interactive";
config.autoAddCss = false;
export const metadata = {
  title: { default: brand.name, template: "%s | " + brand.name },
  description:
    "Luxury restroom trailer rentals for Southern California weddings, parties and corporate events.",
  icons: { icon: "/sunset.svg" },
  robots: { index: false, follow: false },
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const web = await site();
  return (
    <html
      suppressHydrationWarning
      lang="en"
      style={{ "--accent": web.color } as React.CSSProperties}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{document.documentElement.dataset.theme=localStorage.getItem("sunset-theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")}catch{}`,
          }}
        />
      </head>
      <body>
        <header>
          <div className="wrap flex items-center justify-between">
            <Link
              href="/"
              className="logo"
              aria-label={brand.name}
              style={{ backgroundImage: "url(" + brand.logo + ")" }}
            />
            <Menu />
            <Theme />
            <Button asChild>
              <Link href="/quote">Request a quote ↗</Link>
            </Button>
          </div>
        </header>
        <main>{children}</main>
        <footer>
          <div className="wrap">
            <strong>
              {brand.name} · {business.base}
            </strong>
            <div>{web.contact}</div>
            <nav>
              {[
                "Trailers",
                "Service areas",
                "About",
                "FAQ",
                "Blog",
                "Contact",
                "Terms",
                "Privacy",
              ].map((x) => (
                <Link key={x} href={"/" + x.toLowerCase().replace(" ", "-")}>
                  {x}
                </Link>
              ))}
            </nav>
            <small>
              Demonstration only · Reference rates and specifications require
              confirmation. Hero image is illustrative.
            </small>
          </div>
        </footer>
      </body>
    </html>
  );
}
