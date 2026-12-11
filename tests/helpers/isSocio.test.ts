import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isSocio } from "@/helpers/isSocio";
import type { UserWithMemberships } from "@/types";

/** A user carrying just the fields `isSocio` looks at. */
const user = (
	role: "USER" | "MEMBER" | "ADMIN",
	memberships: { year: number; validUntil?: Date | null }[] = [],
) => ({ role, memberships }) as unknown as UserWithMemberships;

/** A membership as the grant writes it: valid through 31 December. */
const card = (year: number) => ({
	year,
	validUntil: new Date(Date.UTC(year, 11, 31)),
});

describe("isSocio", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		// Mid-season: 2026 is the year on sale and in force.
		vi.setSystemTime(new Date("2026-06-01T12:00:00Z"));
	});
	afterEach(() => {
		vi.useRealTimers();
	});

	it("counts a user holding a membership for the current year", () => {
		expect(isSocio(user("USER", [card(2026)]))).toBe(true);
	});

	it("does not count a user with no membership at all", () => {
		expect(isSocio(user("USER"))).toBe(false);
	});

	it("drops a member who has not renewed", () => {
		// 76 users carry the MEMBER role from a past payment while holding no
		// membership for the current year. The role would call them members; the
		// rows are what decide.
		expect(isSocio(user("MEMBER", [card(2025)]))).toBe(false);
	});

	it("ignores the role when the membership says otherwise", () => {
		expect(isSocio(user("MEMBER"))).toBe(false);
		expect(isSocio(user("USER", [card(2026)]))).toBe(true);
	});

	it("does not make an admin a socio by virtue of being an admin", () => {
		expect(isSocio(user("ADMIN"))).toBe(false);
		expect(isSocio(user("ADMIN", [card(2026)]))).toBe(true);
	});

	it("treats a missing user as not a socio", () => {
		expect(isSocio(null)).toBe(false);
	});

	describe("once the next year is on sale (15 December)", () => {
		it("keeps last year's members until their card expires on 31 December", () => {
			vi.setSystemTime(new Date("2026-12-20T10:00:00Z"));
			expect(isSocio(user("USER", [card(2026)]))).toBe(true);
			vi.setSystemTime(new Date("2026-12-31T22:00:00Z"));
			expect(isSocio(user("USER", [card(2026)]))).toBe(true);
			vi.setSystemTime(new Date("2027-01-01T00:00:00Z"));
			expect(isSocio(user("USER", [card(2026)]))).toBe(false);
		});

		it("makes an early renewal count at once", () => {
			vi.setSystemTime(new Date("2026-12-16T10:00:00Z"));
			expect(isSocio(user("USER", [card(2027)]))).toBe(true);
		});
	});
});
