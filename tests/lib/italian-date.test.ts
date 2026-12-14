import { describe, expect, it } from "vitest";
import { italianDateOrEmpty, parseItalianDate } from "@/lib/italian-date";
import { UserFormSchema } from "@/schemas";

describe("parseItalianDate", () => {
	it("reads dd/mm/yyyy, day first", () => {
		// new Date() would swap these into 10 May and 1 December.
		expect(parseItalianDate("05/10/1985")).toEqual(new Date(1985, 9, 5));
		expect(parseItalianDate("12/01/2026")).toEqual(new Date(2026, 0, 12));
		// ...and fail on this one, the source of the stored "Invalid Date".
		expect(parseItalianDate("21/10/1985")).toEqual(new Date(1985, 9, 21));
	});

	it.each([
		"Invalid Date",
		"12/05/20__",
		"12/5/2020",
		"31/02/2020",
		"10/13/2020",
		"",
		null,
		undefined,
	])("rejects %j", (value) => {
		expect(parseItalianDate(value)).toBeNull();
	});
});

describe("italianDateOrEmpty", () => {
	it("keeps a valid stored date as it is, and empties anything else", () => {
		expect(italianDateOrEmpty("21/10/1985")).toBe("21/10/1985");
		expect(italianDateOrEmpty("Invalid Date")).toBe("");
		expect(italianDateOrEmpty(null)).toBe("");
	});
});

describe("UserFormSchema dates", () => {
	const dates = (overrides: Record<string, string | undefined>) =>
		UserFormSchema.shape.dateOfBirth.safeParse(overrides.dateOfBirth).success &&
		UserFormSchema.shape.vdsReleaseDate.safeParse(overrides.vdsReleaseDate)
			.success &&
		UserFormSchema.shape.medicalExamValidDate.safeParse(
			overrides.medicalExamValidDate,
		).success;

	it("accepts real dates, and empty optional ones", () => {
		expect(
			dates({
				dateOfBirth: "21/10/1985",
				vdsReleaseDate: "",
				medicalExamValidDate: undefined,
			}),
		).toBe(true);
	});

	it("refuses what the old form used to save", () => {
		expect(dates({ dateOfBirth: "Invalid Date" })).toBe(false);
		expect(
			dates({ dateOfBirth: "21/10/1985", medicalExamValidDate: "12/05/20__" }),
		).toBe(false);
	});
});
