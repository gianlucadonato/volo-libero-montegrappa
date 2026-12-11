import { beforeEach, describe, expect, it, vi } from "vitest";

const list = vi.hoisted(() => vi.fn());
vi.mock("@/env", () => ({ env: { STRIPE_API_SECRET: "sk_test_x" } }));
vi.mock("stripe", () => ({
	default: vi.fn(function Stripe() {
		return { prices: { list } };
	}),
}));

import { findMembershipPriceId, membershipPriceLookupKey } from "@/lib/stripe";

beforeEach(() => list.mockReset());

describe("membership price lookup", () => {
	it("names the key after the year", () => {
		expect(membershipPriceLookupKey(2027)).toBe("vlm_membership_2027");
	});

	it("asks Stripe for the active price with the year's lookup key", async () => {
		list.mockResolvedValue({ data: [{ id: "price_27" }] });
		await expect(findMembershipPriceId(2027)).resolves.toBe("price_27");
		expect(list).toHaveBeenCalledWith({
			lookup_keys: ["vlm_membership_2027"],
			active: true,
			limit: 1,
		});
	});

	it("returns null when no price has the key", async () => {
		list.mockResolvedValue({ data: [] });
		await expect(findMembershipPriceId(2027)).resolves.toBeNull();
	});
});
