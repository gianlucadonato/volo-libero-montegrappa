import { describe, expect, it } from "vitest";
import {
	ageGroup,
	ageOn,
	comparisonCutoff,
	discipline,
	normaliseProvince,
	paceSeries,
	shiftYears,
	topCounts,
	yearEnd,
} from "@/lib/admin-dashboard";

const d = (iso: string) => new Date(`${iso}T00:00:00Z`);

describe("shiftYears", () => {
	it("keeps month and day", () => {
		expect(shiftYears(d("2026-03-15"), -1)).toEqual(d("2025-03-15"));
	});

	it("turns 29 February into 28 February in a common year", () => {
		expect(shiftYears(d("2024-02-29"), 1)).toEqual(d("2025-02-28"));
	});
});

describe("comparisonCutoff", () => {
	it("stops at today while the year runs", () => {
		expect(comparisonCutoff(2026, d("2026-06-01"))).toEqual(d("2026-06-01"));
	});

	it("takes the whole of a finished year", () => {
		expect(comparisonCutoff(2025, d("2026-06-01"))).toEqual(yearEnd(2025));
	});
});

describe("paceSeries", () => {
	const now = d("2026-02-10");
	const series = paceSeries(
		2026,
		[d("2025-12-05"), d("2026-01-10"), d("2026-01-11")],
		[d("2025-01-03"), d("2025-02-20")],
		now,
	);

	it("runs weekly from 1 November of the year before to 31 December", () => {
		expect(series[0].date).toBe("2025-11-01");
		expect(series.at(-1)?.date).toBe("2026-12-31");
	});

	it("lays last year's members on this year's calendar", () => {
		const midFebruary = series.find((p) => p.date === "2026-02-14");
		expect(midFebruary?.previous).toBe(1);
		expect(series.at(-1)?.previous).toBe(2);
	});

	it("stops this year's line at today, counting up to it", () => {
		const drawn = series.filter((p) => p.current !== null);
		expect(drawn.at(-1)?.current).toBe(3);
		expect(series.at(-1)?.current).toBeNull();
	});
});

describe("ages", () => {
	it("counts whole years, before and after the birthday", () => {
		expect(ageOn(d("1980-06-15"), d("2026-06-14"))).toBe(45);
		expect(ageOn(d("1980-06-15"), d("2026-06-15"))).toBe(46);
	});

	it("groups by decade, with open ends", () => {
		expect(ageGroup(18)).toBe("under30");
		expect(ageGroup(30)).toBe("30s");
		expect(ageGroup(69)).toBe("60s");
		expect(ageGroup(82)).toBe("70plus");
	});
});

describe("normaliseProvince", () => {
	it("reduces every spelling of a province to its code", () => {
		for (const value of ["VI", "vi", "Vicenza ", "VICENZA", "( VI)"]) {
			expect(normaliseProvince(value)).toBe("VI");
		}
	});

	it("keeps places it has no code for, tidied", () => {
		expect(normaliseProvince(" Bayern ")).toBe("BAYERN");
	});

	it("returns null when nothing was entered", () => {
		expect(normaliseProvince("  ")).toBeNull();
		expect(normaliseProvince(null)).toBeNull();
	});
});

describe("topCounts", () => {
	it("keeps the largest and folds the rest into other", () => {
		expect(topCounts(["a", "b", "a", "c", "b", "a", "d"], 2)).toEqual({
			items: [
				{ name: "a", count: 3 },
				{ name: "b", count: 2 },
			],
			other: 2,
		});
	});
});

describe("discipline", () => {
	it("maps the stored values and folds the rest into other", () => {
		expect(discipline("hang-gliding")).toBe("hang_gliding");
		expect(discipline("paragliding")).toBe("paragliding");
		expect(discipline("nothing")).toBe("other");
		expect(discipline(null)).toBe("other");
	});
});
