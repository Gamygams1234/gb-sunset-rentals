import { commit, loopback, readDB, role } from "../../lib/admin/data";
import { collect, payable, draft, issue, mail } from "../../lib/sales/service";
import { ZodError } from "zod";
export async function POST(req: Request) {
  const host = req.headers.get("host") || "";
  if (!loopback(host) || req.headers.get("origin") !== "http://" + host)
    return new Response(null, { status: 403 });
  const data = await req.formData(),
    f = Object.fromEntries([...data].map(([k, v]) => [k, String(v).trim()])),
    op = f.op;
  const customer = op === "pay";
  if (!customer && (await role()) !== "owner")
    return new Response(null, { status: 403 });
  const now = Date.now(),
    db = readDB(now);
  const o = db.orders.find((x) =>
    customer ? !!f.token && x.token === f.token : x.id === f.id,
  );
  const go = (location: string) =>
    new Response(null, { status: 303, headers: { Location: location } });
  const admin = (id: string, invoice = false) =>
    "/admin?tab=" +
    (invoice ? "invoices" : "orders") +
    "&id=" +
    encodeURIComponent(id);
  const back = customer
    ? "/offer?token=" + encodeURIComponent(f.token)
    : admin(o?.id || "", !!o?.invoice);
  try {
    if (customer) {
      if (
        !o ||
        !f.accept ||
        String(payable(o, now)) !== f.expected ||
        Number(f.count) !== o.receipts.length ||
        o.expires <= now
      )
        throw Error();
      collect(db, o, now);
      commit(db, "Private payment " + o.id);
      return go(back + "&success=1");
    }
    if (f.rev !== String(db.revision))
      throw Error("Refresh before saving this order.");
    if (op === "draft") {
      const saved = draft(db, f, data.getAll("unit").map(String), now, o);
      commit(db, "Owner saved " + saved.id);
      return go(admin(saved.id));
    }
    if (!o) throw Error("Order not found.");
    if (op === "issue" || op === "pending")
      issue(db, o, now, !!f.hold, op === "pending");
    else if (op === "revoke") {
      delete o.token;
      delete o.held;
      if (!o.invoice) {
        db.jobs = db.jobs.filter((j) => j.id !== o.id);
        o.status = "Draft";
      }
    } else if (op === "send" && o.token) {
      mail(
        db,
        o,
        o.invoice ? "Invoice " + o.invoice : "Personalized quote",
        now,
      );
      if (o.status === "Quote created") o.status = "Quote sent";
    } else if (op === "offline" && f.amount && f.accept)
      collect(db, o, now, f.amount);
    else if (
      op === "stage" &&
      o.status === "Confirmed" &&
      ["Scheduled", "Delivered", "Completed"].includes(f.stage)
    )
      o.stage = f.stage;
    else throw Error("Check amount and confirm acceptance of terms.");
    commit(db, "Owner " + op + " " + o.id);
    return go(admin(o.id, !!o.invoice) + "&saved=1");
  } catch (e) {
    return go(
      back +
        "&error=" +
        encodeURIComponent(
          customer
            ? "Payment was not recorded. Check availability and terms with our team."
            : e instanceof ZodError
              ? "Check " + e.issues[0].path.join(".") + " and try again."
              : e instanceof Error
                ? e.message
                : "Check order details.",
        ),
    );
  }
}
