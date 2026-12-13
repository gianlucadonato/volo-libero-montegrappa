import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/env", () => ({ env: { STRIPE_API_SECRET: "sk_test_x" } }));
// The real chargeMethod, a mocked API client.
vi.mock("@/lib/stripe", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/lib/stripe")>()),
	stripe: { checkout: { sessions: { retrieve: vi.fn() } } },
}));
vi.mock("@/lib/membership-grant", () => ({ grantMembership: vi.fn() }));
const db = vi.hoisted(() => ({ membership: { findUnique: vi.fn() } }));
vi.mock("@/lib/prisma", () => ({ prisma: db }));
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
		metadata: { userId: "u1", year: "2027" },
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
			year: 2027,
			payment: {
				paymentMethod: "card",
				amount: 4000,
				stripeCheckoutSessionId: "cs_1",
				stripePaymentIntentId: "pi_1",
				stripeChargeId: "ch_1",
				stripePaymentMethod: "apple_pay",
				stripeReceiptUrl: "https://pay.stripe.com/receipts/1",
			},
		});
	});

	it("grants nothing while a delayed payment is still processing", async () => {
		retrieve.mockResolvedValue(
			session({
				status: "complete",
				payment_status: "unpaid",
				payment_intent: { id: "pi_1", status: "processing" },
			}),
		);
		expect(await fulfillCheckout("cs_1")).toEqual({ status: "pending" });
		expect(grant).not.toHaveBeenCalled();
	});

	it("does not call an open, expired or failed session pending", async () => {
		for (const overrides of [
			{ status: "open", payment_intent: null },
			{ status: "expired", payment_intent: null },
			{
				status: "complete",
				payment_intent: { id: "pi_1", status: "requires_payment_method" },
			},
		]) {
			retrieve.mockResolvedValue(
				session({ payment_status: "unpaid", ...overrides }),
			);
			expect(await fulfillCheckout("cs_1")).toEqual({ status: "unpaid" });
		}
		expect(grant).not.toHaveBeenCalled();
	});

	it("leaves another user's session alone, before granting anything", async () => {
		retrieve.mockResolvedValue(session());
		expect(await fulfillCheckout("cs_1", { forUserId: "u2" })).toEqual({
			status: "other_user",
		});
		expect(grant).not.toHaveBeenCalled();
		expect(await fulfillCheckout("cs_1", { forUserId: "u1" })).toEqual({
			status: "granted",
		});
	});

	it("takes the year from the membership row for a session created before #190", async () => {
		retrieve.mockResolvedValue(
			session({
				metadata: { userId: "u1", membershipId: "m26", slug: "VLM26" },
			}),
		);
		db.membership.findUnique.mockResolvedValue({ year: 2026 });
		await fulfillCheckout("cs_1");
		expect(db.membership.findUnique).toHaveBeenCalledWith({
			where: { id: "m26" },
			select: { year: true },
		});
		expect(grant.mock.calls[0][0]).toMatchObject({ userId: "u1", year: 2026 });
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
