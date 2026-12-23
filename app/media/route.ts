import { readFileSync } from "node:fs";
import { join } from "node:path";
import { mockDir } from "../../lib/rentals/store";
export async function GET(req: Request) {
  const name = new URL(req.url).searchParams.get("id") || "";
  if (/^[0-9a-f-]{36}\.(jpeg|webp|png)$/.test(name)) {
    try {
      return new Response(readFileSync(join(mockDir(), name)), {
        headers: {
          "Content-Type": "image/" + name.split(".")[1],
          "X-Content-Type-Options": "nosniff",
        },
      });
    } catch {}
  }
  return new Response(null, { status: 404 });
}
