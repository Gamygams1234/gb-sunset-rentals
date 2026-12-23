export const business = {
  base: "Riverside, CA",
  zone: "America/Los_Angeles",
  deposit: 30,
  balanceDays: 7,
  includedMiles: 20,
  areas: [
    "Inland Empire",
    "Greater Los Angeles",
    "Orange County",
    "High Desert",
    "San Diego",
  ],
};
export const policy = `A ${business.deposit}% non-refundable deposit reserves your date. The remaining ${100 - business.deposit}% is due ${business.balanceDays} days before delivery.`;
export const amenities = [
  "Private stalls",
  "Flushing toilets",
  "Running water",
  "Air conditioning",
  "Sinks & mirrors",
  "Lighting & stereo",
];
export type Category = {
  slug: string;
  name: string;
  description: string;
  guests?: number;
  length?: number;
  cents?: number;
  image?: string;
  setup?: string;
  access?: string;
  durationRuleId?: string;
};
export const catalog: Category[] = [
  {
    slug: "two",
    name: "2-Stall",
    description:
      "A compact choice for backyard celebrations and intimate weddings.",
    guests: 150,
    length: 17,
    cents: 95000,
    image: "/two.png",
  },
  {
    slug: "three",
    name: "3-Stall",
    description: "Three private stalls for receptions and company gatherings.",
    guests: 225,
    length: 19,
    cents: 125000,
    image: "/three.png",
  },
  {
    slug: "four",
    name: "4-Stall",
    description:
      "Our largest featured layout for festivals and larger celebrations.",
    guests: 300,
    length: 24,
    cents: 155000,
    image: "/four.png",
  },
];
export const faq = [
  [
    "What comes with a rental?",
    "Delivery, setup and pickup are included within the local delivery area. Ask about a dedicated attendant or generator. Some models include a generator.",
  ],
  [
    "How far do you deliver?",
    `We serve Southern California from Riverside. The first ${business.includedMiles} miles are included in the reference rates. Additional mileage needs a quote.`,
  ],
  [
    "How do I reserve my date?",
    policy + " This preview creates simulated reservations only.",
  ],
  [
    "What should I check with my venue?",
    "Confirm the space for the trailer, entry route, step clearance and access to power and water with the venue and rental team.",
  ],
];
export const posts = [
  ["wedding", "Planning restroom rentals for an outdoor wedding"],
  ["venue", "What to ask your venue before delivery"],
  ["sizes", "Two, three or four stalls? Comparing layouts"],
];
