import { lookup, codes } from "zipcodes";
// Primary postal names plus locally verified aliases. Unknown matches need review.
export function cities(zip: string) {
  const location = lookup(zip);
  if (location?.state !== "CA" || location.zip !== zip) return [];
  return [location.city, ...(zip === "91706" ? ["Irwindale"] : [])];
}
export function checkCity(city: string, zip: string) {
  if (
    !cities(zip).some(
      (x) => x.toLowerCase() === city.trim().replace(/\s+/g, " ").toLowerCase(),
    )
  )
    throw Error(
      "We couldn’t match the delivery city and ZIP. Check the venue address or request a custom quote.",
    );
}

export const californiaCities = Object.fromEntries(
  Object.values(codes)
    .filter((c) => c.state === "CA")
    .map((c) => [c.zip, cities(c.zip)]),
);
