import { describe, expect, it } from "vitest";
import { profileCardYears } from "@/lib/membership-year";

describe("profileCardYears", () => {
	it("runs from the year on sale back to the signup year while sales are open", () => {
		expect(
			profileCardYears({
				latestYear: 2027,
				signupYear: 2025,
				heldYears: [2025, 2026],
			}),
		).toEqual([2027, 2026, 2025]);
	});

	it("stops at the current year while sales are closed", () => {
		expect(
			profileCardYears({
				latestYear: 2026,
				signupYear: 2025,
				heldYears: [2025, 2026],
			}),
		).toEqual([2026, 2025]);
	});

	it("never goes before the signup year", () => {
		expect(
			profileCardYears({ latestYear: 2027, signupYear: 2026, heldYears: [] }),
		).toEqual([2027, 2026]);
	});

	it("keeps the years without a card in between", () => {
		expect(
			profileCardYears({
				latestYear: 2028,
				signupYear: 2025,
				heldYears: [2025, 2028],
			}),
		).toEqual([2028, 2027, 2026, 2025]);
	});

	it("always includes a card held outside the range", () => {
		// Bought for the year on sale, then sales closed again.
		expect(
			profileCardYears({
				latestYear: 2026,
				signupYear: 2026,
				heldYears: [2027],
			}),
		).toEqual([2027, 2026]);
		// A membership older than the account, from the imported records.
		expect(
			profileCardYears({
				latestYear: 2026,
				signupYear: 2026,
				heldYears: [2025],
			}),
		).toEqual([2026, 2025]);
	});

	it("is a single year for a new user", () => {
		expect(
			profileCardYears({ latestYear: 2026, signupYear: 2026, heldYears: [] }),
		).toEqual([2026]);
	});
});
