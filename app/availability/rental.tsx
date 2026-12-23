"use client";
import { useRef, useState, type ReactNode } from "react";
import { Breakdown } from "../price-breakdown";
import { delivery, type Config } from "../../lib/rentals/pricing";
import { parse, total, type RequestData } from "../../lib/rentals/request";
export function Rental({
  initial,
  today,
  rates,
  room,
  children,
}: {
  initial: RequestData;
  today: string;
  rates: Config;
  room: number;
  children: ReactNode;
}) {
  const [q, set] = useState<RequestData | null>(initial);
  const count = q ? total(q) : 0;
  const referral = q?.zip && !delivery(q.zip, rates);
  const canBook =
    !!q && room > 0 && !referral && q.extra !== "Other" && q.access === "No";
  const over = room > 0 && count > room;
  return (
    <form
      id="rental"
      action={referral ? "/review" : canBook ? "/checkout" : "/quote"}
      onInput={(e) => {
        const values = Object.fromEntries(new FormData(e.currentTarget));
        const parsed = parse(values, today);
        set(parsed.success ? (parsed.data as RequestData) : null);
      }}
    >
      {children}
      {initial.zip ? (
        <input type="hidden" name="zip" value={initial.zip} />
      ) : (
        <label className="block max-w-xs mb-6">
          ZIP for delivery estimate
          <input
            name="zip"
            required
            inputMode="numeric"
            maxLength={5}
            pattern="[0-9]{5}"
            placeholder="Enter ZIP code"
            data-lpignore="true"
          />
        </label>
      )}
      <div className="kicker mt-10">03 · Rental summary</div>
      <div className="panel orderBottom">
        <div aria-live="polite">
          <h3>{count ? count + " selected" : "Your estimate"}</h3>
          {!q ? (
            <p role="alert">Check your quantities and five-digit ZIP.</p>
          ) : over ? (
            <p role="alert">
              Only {room} trailers can be delivered together. Reduce the
              quantity or choose another date.
            </p>
          ) : (
            <>
              {!count && room > 0 && (
                <p>Select a trailer above to see your total.</p>
              )}
              {room > 0 || referral ? (
                <Breakdown q={q} rates={rates} today={today} inline />
              ) : (
                <p>Ask the team about other dates or equipment.</p>
              )}
            </>
          )}
        </div>
        <div className="submitArea">
          <button
            type="submit"
            className="btn"
            disabled={!q || over || (!count && room > 0 && !referral)}
          >
            {referral
              ? "Speak with a representative"
              : canBook
                ? "Continue to checkout →"
                : "Submit for a quote"}
          </button>
          <>
            {canBook && (
              <button
                type="submit"
                formAction="/quote"
                className="underline cursor-pointer"
                disabled={!count || over}
              >
                Submit for a quote
              </button>
            )}
          </>
          <small>
            Next, add your contact details. No reservation or payment is made
            here.
          </small>
        </div>
      </div>
    </form>
  );
}

export function Quantity({
  allowChoice,
  name,
  title,
  n,
  max,
}: {
  allowChoice: boolean;
  name: string;
  title: string;
  n: number;
  max: number;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [value, set] = useState(n);
  function change(step: number) {
    const el = input.current!;
    el.value = String(Math.min(max, Math.max(0, Number(el.value) + step)));
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }
  return (
    <div className="counter" data-picked={value > 0}>
      {allowChoice && (
        <button
          className="chooseSize"
          type="button"
          onClick={() => {
            const fields = Array.from(
              input.current!.form!.querySelectorAll<HTMLInputElement>(
                ".counter input",
              ),
            );
            if (
              fields.reduce((sum, f) => sum + Number(f.value), 0) > 1 &&
              !confirm(
                "Replace your current selection with one " +
                  title +
                  " trailer?",
              )
            )
              return;
            for (const field of fields) {
              field.value = field === input.current ? "1" : "0";
              field.dispatchEvent(new Event("input", { bubbles: true }));
            }
          }}
        >
          Choose {title}
        </button>
      )}
      <label htmlFor={"qty-" + name}>Quantity · {title}</label>
      <div>
        <button
          type="button"
          aria-label={"Remove " + title}
          disabled={!value}
          onClick={() => change(-1)}
        >
          −
        </button>
        <input
          id={"qty-" + name}
          ref={input}
          type="number"
          min={0}
          max={max}
          name={name}
          defaultValue={n}
          onInput={(e) => set(Number(e.currentTarget.value))}
        />
        <button
          type="button"
          aria-label={"Add " + title}
          disabled={value >= max}
          onClick={() => change(1)}
        >
          +
        </button>
      </div>
    </div>
  );
}
