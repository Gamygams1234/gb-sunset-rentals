import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { allocate, type Store } from "./engine";
import { add, instant, localDate, minute } from "./time";
import { defaults } from "./request";
export function seed(now: number): Store {
  const today = localDate(now);
  const store: Store = {
    units: ["two", "two", "three", "three", "four"].map((category, i) => ({
      id: "SLR-" + (101 + i),
      category,
      clean: 60,
      turn: 30,
      active: true,
      maintenance: false,
    })),
    jobs: [],
    blocks: [],
    settings: {
      arrivalLeadMinutes: 180,
      rule: { multiple: false, min: 60, model: "custom" },
      byCategory: {},
      notice: 1440,
      setup: 60,
      collection: 60,
      delivery: ["08:00", "10:00"],
      pickup: ["17:00", "19:00"],
      limits: {
        jobs: 3,
        deliveries: 4,
        pickups: 4,
        employees: 6,
        crews: 3,
        crewSize: 2,
        vehicles: 3,
        perCrewOut: 2,
        perCrewIn: 2,
        simultaneous: 3,
        open: "07:00",
        close: "24:00",
      },
      weekly: { 0: { deliveries: 2 } },
      overrides: { [add(today, 5)]: { jobs: 1, deliveries: 1 } },
    },
  };
  for (const [offset, scope] of [
    [7, {}],
    [9, { unit: "SLR-101" }],
    [11, { category: "four" }],
  ] as const) {
    store.blocks.push({
      ...scope,
      start: instant(add(today, offset), "00:00"),
      end: instant(add(today, offset + 1), "00:00"),
      reason: offset === 9 ? "Maintenance" : "Private closure",
    });
  }
  store.jobs.push(
    allocate(
      store,
      { ...defaults(add(today, 4)), two: 1 },
      now,
      "sample-reservation",
    ),
  );
  store.jobs.push(
    allocate(
      store,
      { ...defaults(add(today, 6)), three: 1 },
      now,
      "sample-hold",
      now + 30 * minute,
    ),
  );
  return store;
}
export function snapshot(now: number, dir = mockDir()) {
  mkdirSync(dir, { recursive: true });
  const path = join(dir, "inventory.json");
  if (!existsSync(path)) {
    try {
      writeFileSync(path, JSON.stringify(seed(now), null, 2), { flag: "wx" });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
  }
  const data: Store = JSON.parse(readFileSync(path, "utf8"));
  const legacy = data as Store & { archivedUnits?: Store["units"] };
  legacy.archivedUnits = [
    ...(legacy.archivedUnits ?? []),
    ...data.units.filter((u) => u.category === "accessible"),
  ];
  data.units = data.units.filter((u) => u.category !== "accessible");
  if (new Set(data.units.map((u) => u.id)).size !== data.units.length)
    throw Error("Duplicate physical ID");
  return data;
}
export function currentFleet() {
  const now = Date.now();
  return { now, store: snapshot(now) };
}

export function mockDir() {
  if (process.env.NETLIFY || process.env.NODE_ENV === "production") {
    return join("/tmp", ".mock");
  }
  return join(
    process.cwd(),
    process.env.SUNSET_TEST === "1"
      ? join(".mock-test", String(Number(process.env.SUNSET_RUN)))
      : ".mock",
  );
}
