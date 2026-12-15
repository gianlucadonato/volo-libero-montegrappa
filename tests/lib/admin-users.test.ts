import { describe, expect, it } from "vitest";
import {
	italianYear,
	matchesMembershipFilter,
	seasonMembershipDate,
	seasonStanding,
} from "@/lib/admin-users";

const club = (year: number, extra = {}) => ({
	year,
	type: "CLUB",
	createdAt: new Date(`${year}-01-05T10:00:00Z`),
	...extra,
});

describe("seasonStanding", () => {
	it("is new on the first season with a membership", () => {
		expect(seasonStanding([club(2026)], 2026)).toBe("new");
	});

	it("is renewed when any earlier season had a membership", () => {
		expect(seasonStanding([club(2025), club(2026)], 2026)).toBe("renewed");
		// Coming back after a gap still counts as a renewal, not a new member.
		expect(seasonStanding([club(2024), club(2026)], 2026)).toBe("renewed");
	});

	it("is lapsed when only the season before had one", () => {
		expect(seasonStanding([club(2025)], 2026)).toBe("lapsed");
	});

	it("is none otherwise, and ignores later seasons and Flycard rows", () => {
		expect(seasonStanding([], 2026)).toBe("none");
		expect(seasonStanding([club(2024)], 2026)).toBe("none");
		expect(seasonStanding([club(2027)], 2026)).toBe("none");
		expect(seasonStanding([{ ...club(2026), type: "FLYCARD" }], 2026)).toBe(
			"none",
		);
	});
});

describe("matchesMembershipFilter", () => {
	it("groups new and renewed as members", () => {
		expect(matchesMembershipFilter("members", "new")).toBe(true);
		expect(matchesMembershipFilter("members", "renewed")).toBe(true);
		expect(matchesMembershipFilter("members", "lapsed")).toBe(false);
	});

	it("counts lapsed members among non-members", () => {
		expect(matchesMembershipFilter("non_members", "lapsed")).toBe(true);
		expect(matchesMembershipFilter("non_members", "none")).toBe(true);
		expect(matchesMembershipFilter("non_members", "new")).toBe(false);
	});

	it("matches the narrow filters exactly", () => {
		expect(matchesMembershipFilter("new", "new")).toBe(true);
		expect(matchesMembershipFilter("new", "renewed")).toBe(false);
		expect(matchesMembershipFilter("lapsed", "none")).toBe(false);
	});
});

describe("seasonMembershipDate", () => {
	it("prefers the date of the payment that bought the membership", () => {
		const paidAt = new Date("2025-12-20T09:00:00Z");
		const user = {
			memberships: [club(2026, { paymentId: "p1" })],
			payments: [{ id: "p1", createdAt: paidAt }],
		};
		expect(seasonMembershipDate(user, 2026)).toEqual(paidAt);
	});

	it("falls back to the membership row, and is null without one", () => {
		const user = { memberships: [club(2026)] };
		expect(seasonMembershipDate(user, 2026)).toEqual(
			new Date("2026-01-05T10:00:00Z"),
		);
		expect(seasonMembershipDate(user, 2025)).toBeNull();
	});
});

describe("italianYear", () => {
	it("uses Italian time around New Year", () => {
		// 23:30 UTC on 31 December is already 1 January in Italy.
		expect(italianYear(new Date("2025-12-31T23:30:00Z"))).toBe(2026);
		expect(italianYear(new Date("2025-12-31T22:30:00Z"))).toBe(2025);
	});
});
