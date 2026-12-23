import { z } from "zod";
import { business } from "./business";
export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: business.zone }).format(
    new Date(),
  );
export const search = z.object({
  date: z.iso
    .date("Choose an event date")
    .refine((v) => v >= today(), "Choose today or later"),
  zip: z.string().regex(/^\d{5}$/, "Enter a five-digit ZIP"),
});
export const inquiry = z.object({
  name: z.string().trim().min(1, "Enter your name"),
  email: z.email("Enter a valid email"),
  message: z.string().trim().min(5, "Please add more detail"),
});
export async function previewInquiry(data: z.infer<typeof inquiry>) {
  return inquiry.parse(data);
}
