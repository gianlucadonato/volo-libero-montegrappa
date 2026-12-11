import { beforeEach, describe, expect, it, vi } from "vitest";

const list = vi.hoisted(() => vi.fn());
vi.mock("@/env", () => ({ env: { STRIPE_API_SECRET: "sk_test_x" } }));
vi.mock("stripe", () => ({
	default: vi.fn(function Stripe() {
		return { prices: { list } };
	}),
}));

import { findMembershipPrice, membershipPriceForDisplay } from "@/lib/stripe";

beforeEach(() => list.mockReset());

describe("membership price lookup", () => {
	it("asks Stripe for the active price with the membership lookup key", async () => {
		list.mockResolvedValue({
			data: [{ id: "price_vlm", unit_amount: 4000, currency: "eur" }],
		});
		await expect(findMembershipPrice()).resolves.toEqual({
			id: "price_vlm",
			unitAmount: 4000,
			currency: "eur",
		});
		expect(list).toHaveBeenCalledWith({
			lookup_keys: ["vlm_membership"],
			active: true,
			limit: 1,
		});
	});

	it("returns null when no price has the key", async () => {
		list.mockResolvedValue({ data: [] });
		await expect(findMembershipPrice()).resolves.toBeNull();
	});

	it("returns null for a price with no fixed amount", async () => {
		list.mockResolvedValue({
			data: [{ id: "price_x", unit_amount: null, currency: "eur" }],
		});
		await expect(findMembershipPrice()).resolves.toBeNull();
	});

	it("caches the price shown on the site", async () => {
		list.mockResolvedValue({
			data: [{ id: "price_vlm", unit_amount: 4000, currency: "eur" }],
		});
		await membershipPriceForDisplay();
		await membershipPriceForDisplay();
		expect(list).toHaveBeenCalledTimes(1);
	});
});
