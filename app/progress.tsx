export function Progress({ step }: { step: number }) {
  return (
    <ol aria-label="Rental progress" className="progressLine">
      {["Trailers", "Delivery", "Review", "Confirmed"].map((s, i) => (
        <li
          key={s}
          aria-current={step === i ? "step" : undefined}
          data-active={step >= i}
        >
          <b>{step > i ? "✓" : i + 1}</b>
          {s}
        </li>
      ))}
    </ol>
  );
}
