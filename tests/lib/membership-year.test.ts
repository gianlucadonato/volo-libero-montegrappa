import { describe, expect, it } from "vitest";
import {
	isMembershipValid,
	membershipYearOnSale,
	validMembershipWhere,
} from "@/lib/membership-year";

const at = (iso: string) => new Date(iso);
const card = (year: number) => ({
	year,
	validUntil: new Date(Date.UTC(year, 11, 31)),
});

describe("membershipYearOnSale", () => {
	it("puts the next year on sale on 15 December, without a deploy", () => {
		expect(membershipYearOnSale(at("2026-12-14T23:59:59Z"))).toBe(2026);
		expect(membershipYearOnSale(at("2026-12-15T00:00:00Z"))).toBe(2027);
		expect(membershipYearOnSale(at("2027-03-01T00:00:00Z"))).toBe(2027);
	});
});

describe("isMembershipValid", () => {
	it("keeps the previous year valid through its last day", () => {
		expect(isMembershipValid(card(2026), at("2026-12-31T23:30:00Z"))).toBe(
			true,
		);
		expect(isMembershipValid(card(2026), at("2027-01-01T00:00:00Z"))).toBe(
			false,
		);
	});

	it("honours a longer validity, like the 2025 card valid until 31 January", () => {
		const extended = {
			year: 2025,
			validUntil: new Date(Date.UTC(2026, 0, 31)),
		};
		expect(isMembershipValid(extended, at("2026-01-20T10:00:00Z"))).toBe(true);
		expect(isMembershipValid(extended, at("2026-02-01T10:00:00Z"))).toBe(false);
	});

	it("counts the year on sale at once and ignores older years", () => {
		expect(isMembershipValid(card(2027), at("2026-12-15T09:00:00Z"))).toBe(
			true,
		);
		expect(isMembershipValid(card(2024), at("2026-06-01T00:00:00Z"))).toBe(
			false,
		);
	});

	it("falls back to 31 December when a row has no end date", () => {
		const open = { year: 2026, validUntil: null };
		expect(isMembershipValid(open, at("2026-12-31T12:00:00Z"))).toBe(true);
		expect(isMembershipValid(open, at("2027-01-02T12:00:00Z"))).toBe(false);
	});
});

describe("validMembershipWhere", () => {
	it("matches the same memberships as isMembershipValid", () => {
		expect(validMembershipWhere(at("2026-12-20T10:00:00Z"))).toEqual({
			OR: [
				{ year: { gte: 2027 } },
				{ year: 2026, validUntil: { gte: at("2026-12-20T00:00:00Z") } },
				{ year: 2026, validUntil: null },
			],
		});
		// Mid-season the open-ended previous year is long over.
		expect(validMembershipWhere(at("2027-06-01T10:00:00Z")).OR).toHaveLength(2);
	});
});
