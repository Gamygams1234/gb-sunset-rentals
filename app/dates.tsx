"use client";
import { useState } from "react";
export function Dates({
  date,
  end,
  today,
}: {
  date: string;
  end: string;
  today: string;
}) {
  const [first, setFirst] = useState(date),
    [last, setLast] = useState(end);
  return (
    <>
      <label>
        Start date
        <input
          name="date"
          type="date"
          required
          min={today}
          value={first}
          onChange={(e) => {
            const v = e.target.value;
            if (first === last || v > last) setLast(v);
            setFirst(v);
          }}
        />
      </label>
      <label>
        End date
        <input
          name="end"
          type="date"
          required
          min={first || today}
          value={last}
          onChange={(e) => setLast(e.target.value)}
        />
      </label>
    </>
  );
}
