import { readDB } from "../lib/admin/data";
import { Breakdown } from "./price-breakdown";
import type { RequestData } from "../lib/rentals/request";
export function Estimate({ q, today }: { q: RequestData; today: string }) {
  return <Breakdown q={q} today={today} rates={readDB().rates} />;
}
