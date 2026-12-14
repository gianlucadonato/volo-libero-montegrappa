import { z } from "zod";

/**
 * How a payment was made: `card` through Stripe, the others recorded by an
 * admin. The `PaymentMethod` enum in the database (#186) has the same values.
 */
export const PaymentMethodSchema = z.enum(["card", "cash", "bank_transfer"]);
export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;
