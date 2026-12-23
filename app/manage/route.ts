import { inquiry } from "../../lib/forms";
import { loadSamples, saveFollowup } from "../../lib/admin/desk";
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { writeFileSync } from "node:fs";
import { z } from "zod";
import {
  commit,
  loopback,
  readDB,
  role,
  sessionKey,
} from "../../lib/admin/data";
import { change } from "../../lib/admin/operations";
import { contrast } from "../../lib/admin/site";
import { mockDir } from "../../lib/rentals/store";
import { parse, describe } from "../../lib/rentals/request";
import { today } from "../../lib/forms";
import { delivery, mockDistance } from "../../lib/rentals/pricing";
import demo from "../../lib/rentals/demo.json";
export async function POST(req: NextRequest) {
  const host = req.headers.get("host") || "";
  if (!loopback(host) || req.headers.get("origin") !== "http://" + host)
    return new Response("Local demo only", { status: 403 });
  const f = await req.formData(),
    get = (k: string) => String(f.get(k) ?? "").trim();
  const op = get("op"),
    tab = /^[a-z]+$/.test(get("tab")) ? get("tab") : "overview";
  function go(path: string) {
    return new NextResponse(null, { status: 303, headers: { Location: path } });
  }
  const back = "/admin?tab=" + tab;
  const flags = {
    httpOnly: true,
    sameSite: "strict" as const,
    path: "/",
    maxAge: 28800,
  };
  if (op === "login" || op === "logout") {
    const access = get("access") === "editor" ? "editor" : "owner";
    const r = go(
      op === "logout"
        ? "/admin"
        : access === "owner"
          ? "/admin"
          : "/admin?tab=editor",
    );
    r.cookies.delete("sunsetPreview");
    if (op === "logout") r.cookies.delete("sunsetOps");
    else r.cookies.set("sunsetOps", sessionKey(access), flags);
    return r;
  }
  if (op === "inquiry") {
    const parsed = inquiry.safeParse(Object.fromEntries(f));
    if (
      !parsed.success ||
      parsed.data.name.length > 100 ||
      parsed.data.email.length > 200 ||
      parsed.data.message.length > 3000
    )
      return new Response(null, { status: 400 });
    const db = readDB();
    db.inquiries ??= [];
    db.inquiries.unshift({ ...parsed.data, at: Date.now() });
    commit(db, "New website inquiry");
    return new Response(null, { status: 201 });
  }
  const access = await role();
  if (
    op !== "request" &&
    (!access ||
      (access !== "owner" && !["draft", "preview", "exit"].includes(op)))
  )
    return new Response("Not authorized", { status: 403 });
  try {
    const db = readDB();
    if (op === "request") {
      const q = parse(Object.fromEntries(f), today());
      if (
        !q.success ||
        !q.data.zip ||
        delivery(q.data.zip) ||
        q.data.date < today()
      )
        throw Error("Choose a valid future long-distance request.");
      const token = randomUUID();
      db.reviews.push({
        token,
        id: "D-" + randomUUID().slice(0, 8),
        date: q.data.date,
        zip: q.data.zip,
        name: z.string().min(1).max(80).parse(get("name")),
        email: z.email().parse(get("email")),
        details: describe(q.data) + " " + get("notes").slice(0, 500),
        miles: mockDistance.lookup(q.data.zip, demo)?.miles,
        status: "Pending",
      });
      commit(db, "New delivery review");
      return go("/review?token=" + token);
    }
    if (op === "exit") {
      const r = go(back);
      r.cookies.delete("sunsetPreview");
      return r;
    }
    if (get("rev") !== String(db.revision))
      throw Error("Data changed. Please reload and try again.");
    if (op === "samples") loadSamples(db, Date.now());
    else if (op === "followup") saveFollowup(db, f);
    else if (["draft", "preview"].includes(op)) {
      const d = db.draft;
      for (const key of [
        "headline",
        "accentText",
        "subtitle",
        "areas",
      ] as const)
        d[key] = z.string().min(1).max(500).parse(get(key));
      d.contact = get("contact").slice(0, 150);
      d.color = z
        .string()
        .regex(/^#[a-f0-9]{6}$/i)
        .parse(get("color"));
      if (contrast(d.color) < 4.5)
        throw Error("Choose a lighter button color for readable text.");
      for (const key in d.descriptions)
        d.descriptions[key] = z
          .string()
          .min(1)
          .max(800)
          .parse(get("description" + key));
      d.faq.forEach((a, i) => {
        a.question = z
          .string()
          .min(1)
          .max(200)
          .parse(get("q" + i));
        a.answer = z
          .string()
          .min(1)
          .max(1200)
          .parse(get("a" + i));
      });
      for (const key in d.photos) {
        const file = f.get("file" + key);
        const photo = d.photos[key];
        if (get("clear" + key)) photo.url = "";
        if (file instanceof File && file.size) {
          if (file.size > 4000000)
            throw Error("Images must be smaller than 4 MB.");
          const bytes = Buffer.from(await file.arrayBuffer());
          const ext =
            bytes.subarray(0, 3).toString("hex") === "ffd8ff"
              ? "jpeg"
              : bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"
                ? "png"
                : bytes.toString("ascii", 0, 4) === "RIFF" &&
                    bytes.toString("ascii", 8, 12) === "WEBP"
                  ? "webp"
                  : "";
          if (!ext) throw Error("Choose PNG, JPEG or WebP.");
          const filename = randomUUID() + "." + ext;
          writeFileSync(join(mockDir(), filename), bytes);
          photo.url = "/media?id=" + filename;
        }
        photo.alt = get("alt" + key).slice(0, 160);
        if (photo.url && !photo.alt)
          throw Error("Describe each uploaded image for screen readers.");
      }
    } else if (op === "publish" || op === "restore") {
      const next =
        op === "publish" ? db.draft : db.history[Number(get("index"))];
      if (!next) throw Error("Version unavailable.");
      db.history = [db.published, ...db.history].slice(0, 10);
      db.published = next;
      db.draft = structuredClone(next);
    } else change(db, f, Date.now());
    commit(db, access + " · " + op + " " + get("id"));
    const r = go(
      back +
        "&saved=" +
        encodeURIComponent(op) +
        (op === "preview" ? "&preview=1#preview" : ""),
    );
    if (op === "preview") r.cookies.set("sunsetPreview", "1", flags);
    else if (["publish", "restore", "draft"].includes(op))
      r.cookies.delete("sunsetPreview");
    return r;
  } catch (e) {
    const message =
      e instanceof z.ZodError
        ? "Check required fields, dates, prices and numeric limits."
        : e instanceof Error && !("code" in e)
          ? e.message
          : "Unable to save.";
    return go(
      (op === "request" ? "/review?" : back + "&").trim() +
        "error=" +
        encodeURIComponent(message),
    );
  }
}
