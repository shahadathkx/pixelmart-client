import { z } from "zod";

export const sellerApplicationSchema = z.object({
  storeName: z.string().trim().min(2, "Store name must be at least 2 characters.").max(100),
  storeDescription: z
    .string()
    .trim()
    .min(20, "Describe your store in at least 20 characters.")
    .max(2000, "Store description must be 2000 characters or fewer."),
  contactEmail: z.string().trim().email("Enter a valid contact email."),
  contactPhone: z
    .string()
    .trim()
    .min(7, "Enter a valid contact phone number.")
    .max(30, "Phone number must be 30 characters or fewer.")
    .refine((value) => {
      const digits = value.replace(/\D/g, "");
      return digits.length >= 7 && digits.length <= 15;
    }, "Enter a valid contact phone number."),
  portfolioLink: z
    .string()
    .trim()
    .url("Enter a valid portfolio URL.")
    .refine((value) => /^https?:\/\//i.test(value), "Portfolio URL must use http or https."),
  experienceNote: z
    .string()
    .trim()
    .min(10, "Tell us a little more about your experience.")
    .max(2000, "Experience note must be 2000 characters or fewer."),
});

export type SellerApplicationInput = z.infer<typeof sellerApplicationSchema>;
