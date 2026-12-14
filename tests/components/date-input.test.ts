import { describe, expect, it } from "vitest";
import { isoToItalian, italianToIso } from "@/components/forms/date-input";

describe("DateInput conversion", () => {
	it("converts both ways", () => {
		expect(italianToIso("08/06/1990")).toBe("1990-06-08");
		expect(isoToItalian("1990-06-08")).toBe("08/06/1990");
	});

	// While the year is typed the input holds 0001, 0019, 0199: each must come
	// back unchanged, or React resets the field.
	it.each(["0001-06-08", "0019-06-08", "0199-06-08", "1990-06-08"])(
		"round-trips %s",
		(iso) => {
			expect(italianToIso(isoToItalian(iso))).toBe(iso);
		},
	);

	it("is empty for an incomplete or empty value", () => {
		expect(isoToItalian("")).toBe("");
		expect(italianToIso("")).toBe("");
		expect(italianToIso(undefined)).toBe("");
	});
});
