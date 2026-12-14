import { describe, expect, it } from "vitest";
import {
	formatItalianDate,
	italianDateOrEmpty,
	parseItalianDate,
	parseProfileDate,
} from "@/lib/italian-date";
import { UserFormSchema } from "@/schemas";

describe("parseItalianDate", () => {
	it("reads dd/mm/yyyy, day first", () => {
		// new Date() would swap these into 10 May and 1 December.
		expect(parseItalianDate("05/10/1985")).toEqual(
			new Date(Date.UTC(1985, 9, 5)),
		);
		expect(parseItalianDate("12/01/2026")).toEqual(
			new Date(Date.UTC(2026, 0, 12)),
		);
		// ...and fail on this one, the source of the stored "Invalid Date".
		expect(parseItalianDate("21/10/1985")).toEqual(
			new Date(Date.UTC(1985, 9, 21)),
		);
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

describe("formatItalianDate", () => {
	it("round-trips with parseItalianDate, whatever the time zone", () => {
		for (const value of ["05/10/1985", "29/02/2024", "31/12/1999"]) {
			expect(formatItalianDate(parseItalianDate(value))).toBe(value);
		}
		expect(formatItalianDate(null)).toBe("");
	});
});

describe("parseProfileDate", () => {
	it("keeps dates in the field's range", () => {
		expect(parseProfileDate("birthDate", "21/10/1985")).toEqual(
			new Date(Date.UTC(1985, 9, 21)),
		);
		expect(parseProfileDate("vdsReleasedOn", "01/01/1970")).not.toBeNull();
		expect(
			parseProfileDate("medicalExamValidUntil", "01/01/2000"),
		).not.toBeNull();
	});

	it.each([
		["birthDate", "21/10/1197"],
		["birthDate", "01/01/2999"],
		["vdsReleasedOn", "31/12/1969"],
		["medicalExamValidUntil", "01/01/2500"],
		["medicalExamValidUntil", "Invalid Date"],
	] as const)("nulls %s %s", (field, value) => {
		expect(parseProfileDate(field, value)).toBeNull();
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
