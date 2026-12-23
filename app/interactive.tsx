"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { search, inquiry, previewInquiry } from "../lib/forms";
import { Button } from "./ui/button";
import { FontAwesomeIcon as Icon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faLocationDot,
  faArrowRight,
  faBars,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
export function Menu() {
  const [open, set] = useState(false),
    path = usePathname();
  return (
    <div
      className="menu"
      onKeyDown={(e) => {
        if (e.key === "Escape") set(false);
      }}
    >
      <button aria-label="Menu" aria-expanded={open} onClick={() => set(!open)}>
        <Icon icon={open ? faXmark : faBars} />
      </button>
      <nav className={open ? "open" : ""}>
        {Object.entries({
          "/": "Home",
          "/trailers": "Our trailers",
          "/service-areas": "Service areas",
          "/availability": "Availability",
          "/faq": "FAQ",
          "/contact": "Contact",
        }).map(([url, x]) => (
          <Link
            aria-current={path === url ? "page" : undefined}
            key={url}
            href={url}
            onClick={() => set(false)}
          >
            {x}
          </Link>
        ))}
      </nav>
    </div>
  );
}
export function Search({
  date = "",
  zip = "",
}: {
  date?: string;
  zip?: string;
}) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(search), defaultValues: { date, zip } });
  return (
    <form
      className="search"
      noValidate
      onSubmit={handleSubmit((values) =>
        router.push("/availability?" + new URLSearchParams(values)),
      )}
    >
      <label>
        <Icon icon={faCalendarDays} /> Event date
        <input aria-label="Event date" type="date" {...register("date")} />
        <em role="alert">{errors.date?.message}</em>
      </label>
      <label>
        <Icon icon={faLocationDot} /> Delivery ZIP code
        <input
          aria-label="Delivery ZIP code"
          inputMode="numeric"
          maxLength={5}
          placeholder="Enter ZIP code"
          {...register("zip")}
        />
        <em role="alert">{errors.zip?.message}</em>
      </label>
      <Button>
        Check availability <Icon icon={faArrowRight} />
      </Button>
    </form>
  );
}
export function Inquiry({ details }: { details: string }) {
  const [done, set] = useState(false);
  const [error, fail] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(inquiry) });
  return (
    <>
      <p>
        Demo form · Use sample details. Saved locally for the owner. No email is
        sent.
      </p>
      {done ? (
        <div role="status">
          Preview complete. Inquiry saved in the demo. No reservation made.{" "}
          <button className="underline" onClick={() => set(false)}>
            Edit
          </button>
        </div>
      ) : (
        <form
          className="inquiry"
          noValidate
          onSubmit={handleSubmit(async (data) => {
            fail(false);
            try {
              const result = await fetch("/manage", {
                method: "POST",
                body: new URLSearchParams({
                  op: "inquiry",
                  ...(await previewInquiry(data)),
                }),
              });
              if (result.status !== 201) throw Error();
              set(true);
            } catch {
              fail(true);
            }
          })}
        >
          <label>
            Name
            <input {...register("name")} />
            {errors.name?.message}
          </label>
          <label>
            Email
            <input type="email" {...register("email")} />
            {errors.email?.message}
          </label>
          <label>
            Message
            <textarea
              rows={5}
              defaultValue={details}
              {...register("message")}
            />
            {errors.message?.message}
          </label>
          {error && (
            <p role="alert">Unable to save. Check your details and retry.</p>
          )}
          <Button>Simulate submission</Button>
        </form>
      )}
    </>
  );
}
