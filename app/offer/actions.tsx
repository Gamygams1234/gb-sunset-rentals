"use client";
import { useRef } from "react";
export function Print() {
  return (
    <button type="button" onClick={() => window.print()}>
      Print or save PDF
    </button>
  );
}
export function Copy({ path }: { path: string }) {
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(location.origin + path);
          alert("Link copied");
        } catch {
          prompt("Copy link", location.origin + path);
        }
      }}
    >
      Copy private link
    </button>
  );
}

export function PaymentModal({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()}>
        Add offline payment
      </button>
      <dialog
        ref={ref}
        aria-label="Offline payment"
        style={{
          margin: "auto",
          background: "var(--surface)",
          color: "var(--ink)",
          maxWidth: "min(92vw,460px)",
          borderRadius: 16,
          padding: 18,
        }}
      >
        {children}
        <button type="button" onClick={() => ref.current?.close()}>
          Cancel
        </button>
      </dialog>
    </>
  );
}
