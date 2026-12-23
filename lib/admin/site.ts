import { brand } from "../brand";
import { catalog, faq, business } from "../business";
export const initialSite = {
  headline: "Luxury restrooms,",
  accentText: "delivered.",
  subtitle:
    "Private, climate-controlled restroom trailers for weddings, private parties and corporate events.",
  color: brand.accent,
  contact: "",
  areas: business.areas.join(", "),
  faq: faq.map(([question, answer]) => ({ question, answer })),
  descriptions: Object.fromEntries(catalog.map((c) => [c.slug, c.description])),
  photos: Object.fromEntries(
    ["hero", ...catalog.map((c) => c.slug)].map((id) => [
      id,
      { url: "", alt: "" },
    ]),
  ),
};
export type Site = typeof initialSite;
export function contrast(hex: string) {
  const light = (c: number) =>
    c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  const lum = (h: string) =>
    [0.2126, 0.7152, 0.0722].reduce(
      (a, w, i) =>
        a + w * light(parseInt(h.slice(1 + i * 2, 3 + i * 2), 16) / 255),
      0,
    );
  return (lum(hex) + 0.05) / (lum("#190e06") + 0.05);
}
