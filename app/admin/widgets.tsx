"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGrid from "@fullcalendar/daygrid";
import timeGrid from "@fullcalendar/timegrid";
import list from "@fullcalendar/list";
import interaction from "@fullcalendar/interaction";
import { contrast } from "../../lib/admin/site";
export function Schedule({
  events,
  today,
}: {
  events: {
    start: string;
    end: string;
    title: string;
    color: string;
    url: string;
  }[];
  today: string;
}) {
  const router = useRouter();
  return (
    <FullCalendar
      plugins={[dayGrid, timeGrid, list, interaction]}
      initialDate={today}
      initialView="dayGridMonth"
      headerToolbar={{
        left: "prev,next today",
        center: "title",
        right: "dayGridMonth,timeGridWeek,timeGridDay,listMonth",
      }}
      buttonText={{ month: "Month", week: "Week", day: "Day", list: "List" }}
      height="auto"
      events={events}
      dayMaxEvents={3}
      dateClick={(e) => {
        router.push("/admin?tab=blocks&date=" + e.dateStr.slice(0, 10));
      }}
    />
  );
}
export function Color({ value }: { value: string }) {
  const [hex, set] = useState(value);
  return (
    <label>
      Button and headline color
      <input
        type="color"
        name="color"
        value={hex}
        onChange={(e) => set(e.target.value)}
      />
      <span style={{ backgroundColor: hex, color: "#190e06", padding: 6 }}>
        {hex} · {contrast(hex).toFixed(1)}:1
      </span>{" "}
      {contrast(hex) < 4.5 ? "Choose a lighter color" : "Readable"}
    </label>
  );
}
export function Preview() {
  const [width, set] = useState(390),
    [src, page] = useState("/");
  return (
    <div id="preview">
      <h2>Draft preview</h2>
      <div className="actions">
        <button type="button" onClick={() => set(390)}>
          Mobile
        </button>
        <button type="button" onClick={() => set(1200)}>
          Desktop
        </button>
        <select
          aria-label="Preview page"
          value={src}
          onChange={(e) => page(e.target.value)}
        >
          {[
            "/",
            "/trailers",
            "/trailers/two",
            "/trailers/three",
            "/trailers/four",

            "/faq",
            "/contact",
            "/service-areas",
          ].map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </div>
      <div style={{ overflow: "auto" }}>
        <iframe
          title="Store preview"
          style={{ width, minWidth: width, height: 680 }}
          src={src}
        />
      </div>
    </div>
  );
}
export function Confirm({
  label,
  name,
  value,
}: {
  label: string;
  name: string;
  value: string;
}) {
  return (
    <button
      name={name}
      value={value}
      onClick={(e) => {
        if (!confirm(label + "?")) e.preventDefault();
      }}
    >
      {label}
    </button>
  );
}
