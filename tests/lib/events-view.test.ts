import { describe, expect, it } from "vitest";
import {
	calendarHref,
	parseDay,
	parseEventsView,
	parseMonth,
} from "@/lib/events-view";

describe("parseEventsView", () => {
	it("defaults to the list", () => {
		expect(parseEventsView({})).toEqual({
			view: "list",
			mode: "month",
			date: null,
		});
	});

	it("reads a calendar state", () => {
		expect(
			parseEventsView({ view: "calendar", mode: "year", date: "2026-06" }),
		).toEqual({ view: "calendar", mode: "year", date: "2026-06" });
	});

	it("reads the agenda mode", () => {
		expect(parseEventsView({ view: "calendar", mode: "agenda" }).mode).toBe(
			"agenda",
		);
	});

	it("falls back on invalid values", () => {
		expect(
			parseEventsView({ view: "grid", mode: "week", date: "2026-13" }),
		).toEqual({ view: "list", mode: "month", date: null });
	});

	it("takes the first of repeated params", () => {
		expect(parseEventsView({ view: ["calendar", "list"] }).view).toBe(
			"calendar",
		);
	});
});

describe("parseMonth / parseDay", () => {
	it("accepts real months and days only", () => {
		expect(parseMonth("2026-01")).toBe("2026-01");
		expect(parseMonth("2026-00")).toBeNull();
		expect(parseDay("2026-02-28")).toBe("2026-02-28");
		expect(parseDay("2026-02-30")).toBeNull();
		expect(parseDay("12/06/2026")).toBeNull();
		expect(parseDay(undefined)).toBeNull();
	});
});

describe("calendarHref", () => {
	it("builds the calendar URL", () => {
		expect(calendarHref("month", "2026-06")).toBe(
			"/events?view=calendar&mode=month&date=2026-06",
		);
		expect(calendarHref("year")).toBe("/events?view=calendar&mode=year");
	});
});
