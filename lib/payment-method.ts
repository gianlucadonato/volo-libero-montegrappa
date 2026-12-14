import { z } from "zod";
import { PaymentMethod } from "@/prisma/generated/enums";

/** How a payment was made, validated against the database enum. */
export const PaymentMethodSchema = z.enum(PaymentMethod);
export type { PaymentMethod };
