import { describe, expect, it } from "vitest";
import { couponNotice, isCouponOver, italianDay } from "@/lib/flycard-coupon";

// The 2026 coupons were loaded with this end date.
const until = new Date("2027-03-01T00:00:36Z");

describe("italianDay", () => {
	it("reads the day in Italy, not in UTC", () => {
		expect(italianDay(new Date("2027-02-28T23:30:00Z"))).toBe("2027-03-01");
		expect(italianDay(new Date("2027-07-31T22:30:00Z"))).toBe("2027-08-01");
	});
});

describe("isCouponOver", () => {
	it("keeps a coupon valid for the whole of its last day", () => {
		expect(isCouponOver(until, new Date("2027-03-01T22:59:00Z"))).toBe(false);
	});

	it("is over from the next day in Italy", () => {
		expect(isCouponOver(until, new Date("2027-03-01T23:00:00Z"))).toBe(true);
	});

	it("never ends without a date", () => {
		expect(isCouponOver(null, new Date("2030-01-01"))).toBe(false);
	});
});

describe("couponNotice", () => {
	it("says too late after the last valid day", () => {
		expect(couponNotice(until, new Date("2027-05-10"))).toEqual({
			kind: "too_late",
			until,
		});
	});

	it("says pending while the coupons were still valid", () => {
		expect(couponNotice(until, new Date("2027-01-10"))).toEqual({
			kind: "pending",
		});
	});

	it("says pending when no coupon is loaded yet", () => {
		expect(couponNotice(null, new Date("2027-05-10"))).toEqual({
			kind: "pending",
		});
	});
});
