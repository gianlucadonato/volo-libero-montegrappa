import { expect, it } from "vitest";
import { formatNewsDay, newsYear } from "@/lib/news-date";

it("uses the Italian day, for dates with and without a time", () => {
	expect(formatNewsDay(new Date("2026-10-06T00:00:00Z"), "it")).toBe(
		"6 ottobre 2026",
	);
	const newYearsEve = new Date("2023-12-31T23:30:00Z");
	expect(formatNewsDay(newYearsEve, "it")).toBe("1 gennaio 2024");
	expect(newsYear(newYearsEve)).toBe(2024);
});
