import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import type { ComponentProps } from "react";
const styles = cva(
  "btn inline-flex items-center justify-center gap-3 font-bold",
);
export function Button({
  asChild,
  className,
  ...props
}: ComponentProps<"button"> & { asChild?: boolean }) {
  const Component = asChild ? Slot : "button";
  return <Component className={styles({ className })} {...props} />;
}
