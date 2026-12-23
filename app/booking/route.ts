import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { commit, readDB, loopback } from "../../lib/admin/data";
import { hold, release, simulate, active } from "../../lib/rentals/checkout";
import { parse, params } from "../../lib/rentals/request";
import { today } from "../../lib/forms";
function go(url: string) {
  return new NextResponse(null, {
    status: 303,
    headers: { Location: url, "Cache-Control": "no-store" },
  });
}
export async function POST(req: NextRequest) {
  const host = req.headers.get("host") || "";
  if (!loopback(host) || req.headers.get("origin") !== "http://" + host)
    return new Response("Local demo only", { status: 403 });
  const data = Object.fromEntries(await req.formData());
  const now = Date.now(),
    db = readDB(now);
  const start = data.op === "hold";
  let path = "/checkout";
  try {
    if (start) {
      const parsed = parse(data, today());
      if (parsed.success) path = "/checkout?" + params(parsed.data);
      const b = hold(db, data, now);
      commit(db, "Checkout hold " + b.id);
      const res = go("/checkout?id=" + b.id);
      res.cookies.set("slr-" + b.id, b.token, {
        httpOnly: true,
        sameSite: "strict",
        path: "/",
        maxAge: 86400,
      });
      return res;
    }
    const b = db.bookings.find(
      (x) =>
        x.id === data.id && req.cookies.get("slr-" + x.id)?.value === x.token,
    );
    if (!b) return new Response("Checkout unavailable", { status: 403 });
    path = "/checkout?id=" + b.id;
    if (b.status === "Confirmed") return go("/confirmation?id=" + b.id);
    if (data.op === "release" && active(b)) {
      release(db, b, "Released");
      commit(db, "Released " + b.id);
      return go("/availability?" + params(b.cart) + "#results");
    }
    if (data.op !== "pay" && data.op !== "fail") throw Error("Invalid action.");
    simulate(db, b, now, data.accept === "yes", data.op === "fail");
    commit(db, "Simulated " + b.payment + " " + b.id);
    return go(data.op === "fail" ? path : "/confirmation?id=" + b.id);
  } catch (e) {
    const message =
      e instanceof z.ZodError
        ? "Check your name, email, phone and full delivery address."
        : e instanceof Error && !("code" in e)
          ? e.message
          : "Could not save the booking. Please refresh.";
    return go(
      path +
        (path.includes("?") ? "&" : "?") +
        "error=" +
        encodeURIComponent(message),
    );
  }
}
