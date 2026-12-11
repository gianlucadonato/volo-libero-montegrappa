import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/stripe", () => ({
	stripe: { checkout: { sessions: { retrieve: vi.fn() } } },
}));
vi.mock("@/lib/membership-grant", () => ({ grantMembership: vi.fn() }));
vi.mock("@/lib/logger", () => {
	const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
	return { logger: { ...log, child: () => log } };
});

import { grantMembership } from "@/lib/membership-grant";
import { stripe } from "@/lib/stripe";
import { fulfillCheckout } from "@/lib/stripe-fulfilment";

const retrieve = stripe.checkout.sessions.retrieve as unknown as ReturnType<
	typeof vi.fn
>;
const grant = grantMembership as unknown as ReturnType<typeof vi.fn>;

function session(overrides: Record<string, unknown> = {}) {
	return {
		id: "cs_1",
		payment_status: "paid",
		amount_total: 4000,
		metadata: { userId: "u1", membershipId: "m27", slug: "VLM27" },
		payment_intent: {
			id: "pi_1",
			latest_charge: {
				id: "ch_1",
				receipt_url: "https://pay.stripe.com/receipts/1",
				payment_method_details: {
					type: "card",
					card: { wallet: { type: "apple_pay" } },
				},
			},
		},
		...overrides,
	};
}

beforeEach(() => {
	vi.clearAllMocks();
	grant.mockResolvedValue({ status: "granted" });
});

describe("fulfillCheckout", () => {
	it("reads the session back from Stripe with its charge expanded", async () => {
		retrieve.mockResolvedValue(session());
		await fulfillCheckout("cs_1");
		expect(retrieve).toHaveBeenCalledWith("cs_1", {
			expand: ["payment_intent.latest_charge"],
		});
	});

	it("grants a paid session with the charge details stored at once", async () => {
		retrieve.mockResolvedValue(session());
		expect(await fulfillCheckout("cs_1")).toEqual({ status: "granted" });
		expect(grant).toHaveBeenCalledWith({
			userId: "u1",
			membershipId: "m27",
			payment: {
				paymentMethod: "card",
				amount: 4000,
				slug: "VLM27",
				stripeCheckoutSessionId: "cs_1",
				stripePaymentIntentId: "pi_1",
				stripeChargeId: "ch_1",
				stripePaymentMethod: "apple_pay",
				stripeReceiptUrl: "https://pay.stripe.com/receipts/1",
			},
		});
	});

	it("grants nothing while a delayed payment is still pending", async () => {
		retrieve.mockResolvedValue(
			session({ payment_status: "unpaid", payment_intent: null }),
		);
		expect(await fulfillCheckout("cs_1")).toEqual({ status: "unpaid" });
		expect(grant).not.toHaveBeenCalled();
	});

	it("ignores a session that is not a membership purchase", async () => {
		retrieve.mockResolvedValue(session({ metadata: {} }));
		expect(await fulfillCheckout("cs_1")).toEqual({
			status: "not_membership",
		});
		expect(grant).not.toHaveBeenCalled();
	});

	it("falls back to the method type when the card has no wallet", async () => {
		const plain = session();
		plain.payment_intent.latest_charge.payment_method_details = {
			type: "revolut_pay",
		} as never;
		retrieve.mockResolvedValue(plain);
		await fulfillCheckout("cs_1");
		expect(grant.mock.calls[0][0].payment.stripePaymentMethod).toBe(
			"revolut_pay",
		);
	});
});
