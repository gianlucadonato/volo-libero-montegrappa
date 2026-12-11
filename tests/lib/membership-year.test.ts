import { describe, expect, it } from "vitest";
import { isMembershipValid, validMembershipWhere } from "@/lib/membership-year";

const at = (iso: string) => new Date(iso);
const card = (year: number) => ({
	year,
	validUntil: new Date(Date.UTC(year, 11, 31)),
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

	it("counts a renewal for next year at once and ignores expired years", () => {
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
	it("filters on the last valid day, whatever year is on sale", () => {
		expect(validMembershipWhere(at("2026-12-20T10:00:00Z"))).toEqual({
			OR: [
				{ validUntil: { gte: at("2026-12-20T00:00:00Z") } },
				{ validUntil: null, year: { gte: 2026 } },
			],
		});
	});
});
