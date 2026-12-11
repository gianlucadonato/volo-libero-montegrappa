import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/auth", () => ({ auth: { api: { getSession: vi.fn() } } }));
vi.mock("next/headers", () => ({
	headers: vi.fn().mockResolvedValue(new Headers()),
}));
vi.mock("server-only", () => ({}));
// Outside a request next-intl has no config: translate from the real messages.
vi.mock("next-intl/server", async () => {
	const { createTranslator } = await import("next-intl");
	return {
		getTranslations: async ({
			locale,
			namespace,
		}: {
			locale: "it" | "en" | "de";
			namespace: string;
		}) =>
			createTranslator({
				locale,
				namespace,
				messages: (await import(`@/messages/${locale}.json`)).default,
			}),
	};
});
const env = vi.hoisted(() => ({
	NEXT_PUBLIC_APP_URL: "https://club.example",
	MEMBERSHIP_YEAR_ON_SALE: 2027,
	MEMBERSHIP_SALES_OPEN: true,
}));
vi.mock("@/env", () => ({ env }));
vi.mock("@/lib/onboarding", () => ({
	getOnboardingStatus: vi.fn().mockResolvedValue("complete"),
}));
vi.mock("@/lib/logger", () => {
	const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
	return { logger: { ...log, child: () => log } };
});
vi.mock("@/lib/prisma", () => ({
	prisma: {
		membership: { findFirst: vi.fn() },
		userMembership: { findUnique: vi.fn() },
	},
}));
vi.mock("@/lib/stripe", () => ({
	stripe: {
		checkout: { sessions: { create: vi.fn() } },
		prices: { list: vi.fn() },
	},
	MEMBERSHIP_PRICE_LOOKUP_KEY: "vlm_membership",
	findMembershipPrice: vi.fn(),
}));

import { POST } from "@/app/api/stripe/checkout/route";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { findMembershipPrice, stripe } from "@/lib/stripe";

const getSession = auth.api.getSession as unknown as ReturnType<typeof vi.fn>;
const db = prisma as unknown as {
	membership: { findFirst: ReturnType<typeof vi.fn> };
	userMembership: { findUnique: ReturnType<typeof vi.fn> };
};
const createSession = stripe.checkout.sessions.create as unknown as ReturnType<
	typeof vi.fn
>;

const findPrice = findMembershipPrice as unknown as ReturnType<typeof vi.fn>;

const request = () =>
	new Request("http://localhost/api/stripe/checkout", {
		method: "POST",
		body: JSON.stringify({ locale: "it" }),
	});

beforeEach(() => {
	vi.clearAllMocks();
	getSession.mockResolvedValue({ user: { id: "u1", email: "u1@example.com" } });
	db.membership.findFirst.mockResolvedValue({
		id: "m27",
		slug: "VLM27",
		year: 2027,
	});
	findPrice.mockResolvedValue({
		id: "price_vlm",
		unitAmount: 4000,
		currency: "eur",
	});
	db.userMembership.findUnique.mockResolvedValue(null);
	createSession.mockResolvedValue({
		id: "cs_1",
		url: "https://checkout.stripe.com/c/cs_1",
		customer_email: "u1@example.com",
		metadata: { userId: "u1" },
	});
});

describe("POST /api/stripe/checkout", () => {
	it("returns only the Checkout URL", async () => {
		const response = await POST(request());
		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({
			ok: true,
			result: { url: "https://checkout.stripe.com/c/cs_1" },
		});
	});

	it("sends the member back with the session id, for the success page", async () => {
		await POST(request());
		expect(createSession.mock.calls[0][0]).toMatchObject({
			success_url:
				"https://club.example/membership/success?session_id={CHECKOUT_SESSION_ID}",
			metadata: { userId: "u1", membershipId: "m27", slug: "VLM27" },
		});
	});

	it("refuses every purchase while sales are closed", async () => {
		env.MEMBERSHIP_SALES_OPEN = false;
		try {
			const response = await POST(request());
			expect(response.status).toBe(403);
			expect(await response.json()).toEqual({ error: "SALES_CLOSED" });
			expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
		} finally {
			env.MEMBERSHIP_SALES_OPEN = true;
		}
	});

	it("sells the year set in MEMBERSHIP_YEAR_ON_SALE", async () => {
		await POST(request());
		expect(db.membership.findFirst).toHaveBeenCalledWith({
			where: { year: 2027 },
		});
	});

	it("refuses a user who already holds the membership on sale", async () => {
		db.userMembership.findUnique.mockResolvedValue({ id: 1 });
		const response = await POST(request());
		expect(response.status).toBe(409);
		expect(await response.json()).toEqual({ error: "ALREADY_MEMBER" });
		expect(createSession).not.toHaveBeenCalled();
	});

	it("charges the price found by the lookup key, naming the year", async () => {
		await POST(request());
		expect(findPrice).toHaveBeenCalled();
		expect(createSession.mock.calls[0][0]).toMatchObject({
			line_items: [{ price: "price_vlm", quantity: 1 }],
			custom_text: {
				submit: { message: "Iscrizione al club per l'anno 2027." },
			},
			payment_intent_data: { description: "Membership 2027" },
		});
	});

	it("fails clearly when there is no membership for the year on sale", async () => {
		db.membership.findFirst.mockResolvedValue(null);
		const response = await POST(request());
		expect(response.status).toBe(500);
		expect(createSession).not.toHaveBeenCalled();
	});

	it("fails clearly when no active Stripe price has the lookup key", async () => {
		findPrice.mockResolvedValue(null);
		const response = await POST(request());
		expect(response.status).toBe(500);
		expect(createSession).not.toHaveBeenCalled();
	});
});
