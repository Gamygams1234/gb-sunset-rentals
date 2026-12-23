"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="wrap">
      <p role="alert">We couldn’t check the fleet. Please try again.</p>
      <button className="btn" onClick={reset}>
        Try again
      </button>
    </section>
  );
}
