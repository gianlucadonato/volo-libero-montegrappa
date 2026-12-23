import { describe, expect, it } from "vitest";
import {
	buildIcsCalendar,
	type CalendarEventSource,
	escapeIcsText,
	foldIcsLine,
	getEventTiming,
	googleCalendarUrl,
	htmlToText,
	outlookCalendarUrl,
	parseTime,
	subscriptionUrls,
	toCalendarEntries,
	toDayString,
} from "@/lib/event-calendar";

const labels = { optionalDate: "Data opzionale", membersOnly: "solo soci" };
const siteUrl = "https://club.example";

// Dates are stored as UTC midnight of the chosen day, as upsertEvent does.
const event = (overrides: Partial<CalendarEventSource> = {}) => ({
	id: "evt1",
	title: "Raduno",
	description: "<p>Ritrovo al decollo</p>",
	eventDate: new Date("2026-06-12"),
	optionalDate: null,
	startTime: null,
	endTime: null,
	location: "Borso del Grappa",
	isMemberOnly: false,
	updatedAt: new Date("2026-05-01T10:00:00Z"),
	...overrides,
});

const unfold = (ics: string) => ics.replace(/\r\n /g, "");

describe("toDayString", () => {
	it("reads the stored day in UTC", () => {
		expect(toDayString(new Date("2026-06-12T00:00:00Z"))).toBe("2026-06-12");
		expect(toDayString("2026-06-12T00:00:00.000Z")).toBe("2026-06-12");
	});

	it("is null for missing or invalid values", () => {
		expect(toDayString(null)).toBeNull();
		expect(toDayString("nope")).toBeNull();
	});
});

describe("parseTime", () => {
	it("accepts HH:mm and close variants", () => {
		expect(parseTime("09:30")).toEqual({ hours: 9, minutes: 30 });
		expect(parseTime("9.05")).toEqual({ hours: 9, minutes: 5 });
	});

	it("rejects anything else", () => {
		for (const value of ["", "24:00", "12:60", "mattina", "9", null]) {
			expect(parseTime(value)).toBeNull();
		}
	});
});

describe("getEventTiming", () => {
	it("is all-day without a start time, with an exclusive end", () => {
		expect(getEventTiming(event())).toEqual({
			allDay: true,
			day: "2026-06-12",
			endDay: "2026-06-13",
		});
	});

	it("falls back to all-day when the start time doesn't parse", () => {
		expect(getEventTiming(event({ startTime: "pomeriggio" }))?.allDay).toBe(
			true,
		);
	});

	it("reads times as Italian time, in summer (UTC+2)", () => {
		const timing = getEventTiming(
			event({ startTime: "09:00", endTime: "17:30" }),
		);
		expect(timing).toEqual({
			allDay: false,
			start: new Date("2026-06-12T07:00:00Z"),
			end: new Date("2026-06-12T15:30:00Z"),
		});
	});

	it("reads times as Italian time, in winter (UTC+1)", () => {
		const timing = getEventTiming(
			event({ eventDate: new Date("2026-12-20"), startTime: "20:00" }),
		);
		expect(timing).toMatchObject({
			start: new Date("2026-12-20T19:00:00Z"),
		});
	});

	it("lasts two hours without a usable end time", () => {
		for (const endTime of [null, "08:00", "boh"]) {
			const timing = getEventTiming(event({ startTime: "09:00", endTime }));
			expect(timing).toMatchObject({
				start: new Date("2026-06-12T07:00:00Z"),
				end: new Date("2026-06-12T09:00:00Z"),
			});
		}
	});
});

describe("toCalendarEntries", () => {
	const now = new Date("2026-06-01T12:00:00Z");

	it("gives one entry without an optional date", () => {
		const entries = toCalendarEntries(event({ startTime: "9:00" }), now);
		expect(entries).toEqual([
			{
				id: "evt1:main",
				groupId: "evt1",
				title: "Raduno",
				start: "2026-06-12",
				allDay: true,
				url: "/events/evt1",
				extendedProps: {
					eventId: "evt1",
					kind: "main",
					time: "09:00",
					isMemberOnly: false,
					isPast: false,
				},
			},
		]);
	});

	it("adds a separate entry on the optional date, even in another month", () => {
		const entries = toCalendarEntries(
			event({ optionalDate: new Date("2026-07-03") }),
			now,
		);
		expect(entries.map((e) => [e.start, e.extendedProps.kind])).toEqual([
			["2026-06-12", "main"],
			["2026-07-03", "optional"],
		]);
		expect(new Set(entries.map((e) => e.url))).toEqual(
			new Set(["/events/evt1"]),
		);
	});

	it("ignores an optional date equal to the main one", () => {
		expect(
			toCalendarEntries(event({ optionalDate: new Date("2026-06-12") }), now),
		).toHaveLength(1);
	});

	it("marks past events by the Italian day", () => {
		// 23:30 UTC on the 12th is already the 13th in Italy.
		const late = new Date("2026-06-12T23:30:00Z");
		expect(toCalendarEntries(event(), late)[0].extendedProps.isPast).toBe(true);
		const morning = new Date("2026-06-12T06:00:00Z");
		expect(toCalendarEntries(event(), morning)[0].extendedProps.isPast).toBe(
			false,
		);
	});
});

describe("htmlToText", () => {
	it("keeps paragraphs and decodes entities", () => {
		expect(
			htmlToText("<p>Ciao &amp; benvenuti</p><p>Riga<br/>due &#233;</p>"),
		).toBe("Ciao & benvenuti\nRiga\ndue é");
	});

	it("puts list items on consecutive lines", () => {
		expect(
			htmlToText("<ul><li><p>uno</p></li><li><p>due</p></li></ul><p>tre</p>"),
		).toBe("uno\ndue\ntre");
	});
});

describe("escapeIcsText", () => {
	it("escapes backslashes, semicolons, commas and newlines", () => {
		expect(escapeIcsText("a\\b;c,d\ne")).toBe(String.raw`a\\b\;c\,d\ne`);
	});
});

describe("foldIcsLine", () => {
	it("leaves short lines alone", () => {
		expect(foldIcsLine("SUMMARY:Raduno")).toBe("SUMMARY:Raduno");
	});

	it("folds at 75 octets without splitting a character", () => {
		const line = `DESCRIPTION:${"è".repeat(100)}`;
		const folded = foldIcsLine(line);
		const encoder = new TextEncoder();
		for (const part of folded.split("\r\n")) {
			expect(encoder.encode(part).length).toBeLessThanOrEqual(75);
		}
		expect(folded.replace(/\r\n /g, "")).toBe(line);
	});
});

describe("buildIcsCalendar", () => {
	it("builds an all-day VEVENT with a stable UID", () => {
		const ics = buildIcsCalendar([event()], { siteUrl, labels });
		expect(ics.endsWith("\r\n")).toBe(true);
		const text = unfold(ics);
		expect(text).toContain("BEGIN:VCALENDAR\r\nVERSION:2.0");
		expect(text).toContain("UID:event-evt1@vololiberomontegrappa.it");
		expect(text).toContain("DTSTART;VALUE=DATE:20260612");
		expect(text).toContain("DTEND;VALUE=DATE:20260613");
		expect(text).toContain("DTSTAMP:20260501T100000Z");
		expect(text).toContain("SUMMARY:Raduno");
		expect(text).toContain("LOCATION:Borso del Grappa");
		expect(text).toContain(
			"DESCRIPTION:Ritrovo al decollo\\n\\nhttps://club.example/events/evt1",
		);
		expect(text).toContain("URL:https://club.example/events/evt1");
	});

	it("uses UTC times for timed events", () => {
		const text = unfold(
			buildIcsCalendar([event({ startTime: "09:00", endTime: "12:00" })], {
				siteUrl,
				labels,
			}),
		);
		expect(text).toContain("DTSTART:20260612T070000Z");
		expect(text).toContain("DTEND:20260612T100000Z");
	});

	it("mentions the optional date and member-only events", () => {
		const text = unfold(
			buildIcsCalendar(
				[event({ optionalDate: new Date("2026-06-13"), isMemberOnly: true })],
				{ siteUrl, labels },
			),
		);
		expect(text).toContain("SUMMARY:Raduno (solo soci)");
		expect(text).toContain("DESCRIPTION:Data opzionale: 13/06/2026\\n\\n");
	});

	it("adds the feed headers when asked", () => {
		const text = buildIcsCalendar([event(), event({ id: "evt2" })], {
			siteUrl,
			labels,
			name: "Club, VLM",
			refreshHours: 6,
		});
		expect(text).toContain("X-WR-CALNAME:Club\\, VLM");
		expect(text).toContain("X-WR-TIMEZONE:Europe/Rome");
		expect(text).toContain("REFRESH-INTERVAL;VALUE=DURATION:PT6H");
		expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(2);
	});

	it("skips events with an invalid date", () => {
		const text = buildIcsCalendar([event({ eventDate: "nope" })], {
			siteUrl,
			labels,
		});
		expect(text).not.toContain("BEGIN:VEVENT");
	});
});

describe("add-to-calendar links", () => {
	it("builds a Google Calendar template link", () => {
		const url = new URL(
			googleCalendarUrl(event({ startTime: "09:00" }), { siteUrl, labels }) ??
				"",
		);
		expect(url.origin + url.pathname).toBe(
			"https://calendar.google.com/calendar/render",
		);
		expect(url.searchParams.get("action")).toBe("TEMPLATE");
		expect(url.searchParams.get("text")).toBe("Raduno");
		expect(url.searchParams.get("dates")).toBe(
			"20260612T070000Z/20260612T090000Z",
		);
		expect(url.searchParams.get("location")).toBe("Borso del Grappa");
		expect(url.searchParams.get("details")).toContain(
			"https://club.example/events/evt1",
		);
	});

	it("uses date-only ranges for all-day events", () => {
		const google = new URL(
			googleCalendarUrl(event(), { siteUrl, labels }) ?? "",
		);
		expect(google.searchParams.get("dates")).toBe("20260612/20260613");
		const outlook = new URL(
			outlookCalendarUrl(event(), { siteUrl, labels }) ?? "",
		);
		expect(outlook.searchParams.get("startdt")).toBe("2026-06-12");
		expect(outlook.searchParams.get("enddt")).toBe("2026-06-13");
		expect(outlook.searchParams.get("allday")).toBe("true");
	});

	it("shortens long descriptions but keeps the link", () => {
		const url = new URL(
			googleCalendarUrl(event({ description: "x".repeat(5000) }), {
				siteUrl,
				labels,
			}) ?? "",
		);
		const details = url.searchParams.get("details") ?? "";
		expect(details.length).toBeLessThan(800);
		expect(details).toContain("https://club.example/events/evt1");
	});
});

describe("subscriptionUrls", () => {
	it("builds webcal, Google and Outlook subscription links", () => {
		const urls = subscriptionUrls(siteUrl, "VLM");
		expect(urls.https).toBe("https://club.example/api/events/calendar.ics");
		expect(urls.webcal).toBe("webcal://club.example/api/events/calendar.ics");
		expect(urls.google).toBe(
			"https://calendar.google.com/calendar/r?cid=webcal%3A%2F%2Fclub.example%2Fapi%2Fevents%2Fcalendar.ics",
		);
		const outlook = new URL(urls.outlook);
		expect(outlook.searchParams.get("url")).toBe(urls.https);
		expect(outlook.searchParams.get("name")).toBe("VLM");
	});
});
