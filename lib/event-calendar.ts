/**
 * Everything that turns an event into a calendar entry: the entries of the
 * calendar view on /events, the `.ics` file of one event, the subscribable
 * feed of all events, and the "add to Google / Outlook" links. One module so
 * that all of them agree on dates, times and wording.
 *
 * Event dates are stored as UTC midnight of the chosen day (the form sends
 * `yyyy-mm-dd`), so the day is always read in UTC. `startTime` / `endTime` are
 * the `HH:mm` of an `<input type="time">`, meant as Italian local time; older
 * rows may hold anything, so a value that doesn't parse makes the entry
 * all-day instead of guessing.
 *
 * `optionalDate` means either the second day of an event or a backup day, and
 * nothing in the data says which. So it is never merged with the main date
 * into a multi-day entry: the calendar view shows it as its own entry, and the
 * exported entry mentions it in the description.
 */

import { TZDate } from "@date-fns/tz";

export const EVENT_TIME_ZONE = "Europe/Rome";

/** Domain of the iCalendar `UID`s. Fixed, so an imported event keeps its identity. */
const UID_DOMAIN = "vololiberomontegrappa.it";

/** Length of an event that has a start time but no usable end time. */
const DEFAULT_DURATION_MS = 2 * 60 * 60 * 1000;

const DAY_MS = 24 * 60 * 60 * 1000;

/** The event fields the calendar needs. Dates may arrive serialised. */
export interface CalendarEventSource {
	id: string;
	title: string;
	description?: string | null;
	eventDate: Date | string;
	optionalDate?: Date | string | null;
	startTime?: string | null;
	endTime?: string | null;
	location?: string | null;
	isMemberOnly?: boolean;
	updatedAt?: Date | string | null;
}

/** Words that end up in exported calendars, in the reader's language. */
export interface CalendarLabels {
	/** Prefix of the optional date in the description, e.g. "Data opzionale". */
	optionalDate: string;
	/** Appended to the title of member-only events, e.g. "solo soci". */
	membersOnly: string;
}

// ---------------------------------------------------------------------------
// Dates and times
// ---------------------------------------------------------------------------

/** `yyyy-mm-dd` of a stored event date (UTC midnight), or null if invalid. */
export function toDayString(value: Date | string | null | undefined) {
	if (!value) return null;
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return null;
	return date.toISOString().slice(0, 10);
}

/** Parses `HH:mm` (also `H:mm`, `HH.mm`) strictly. */
export function parseTime(value: string | null | undefined) {
	const match = value?.trim().match(/^(\d{1,2})[:.](\d{2})$/);
	if (!match) return null;
	const hours = Number(match[1]);
	const minutes = Number(match[2]);
	if (hours > 23 || minutes > 59) return null;
	return { hours, minutes };
}

/** `HH:mm` for display, or null when the value doesn't parse. */
export function formatTime(value: string | null | undefined) {
	const time = parseTime(value);
	if (!time) return null;
	return `${String(time.hours).padStart(2, "0")}:${String(time.minutes).padStart(2, "0")}`;
}

/** The UTC instant of a wall-clock time in Italy on the given `yyyy-mm-dd`. */
function romeInstant(day: string, time: { hours: number; minutes: number }) {
	const [year, month, date] = day.split("-").map(Number);
	return new Date(
		new TZDate(
			year,
			month - 1,
			date,
			time.hours,
			time.minutes,
			EVENT_TIME_ZONE,
		).getTime(),
	);
}

function addDays(day: string, days: number) {
	return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS)
		.toISOString()
		.slice(0, 10);
}

export type EventTiming =
	| { allDay: true; day: string; endDay: string }
	| { allDay: false; start: Date; end: Date };

/**
 * When the main date of an event takes place. All-day when there is no
 * parseable start time; `endDay` is exclusive, as calendars expect. An end time
 * that is missing or not after the start gives a two-hour slot.
 */
export function getEventTiming(event: CalendarEventSource): EventTiming | null {
	const day = toDayString(event.eventDate);
	if (!day) return null;
	const startTime = parseTime(event.startTime);
	if (!startTime) return { allDay: true, day, endDay: addDays(day, 1) };
	const start = romeInstant(day, startTime);
	const endTime = parseTime(event.endTime);
	const end = endTime ? romeInstant(day, endTime) : null;
	return {
		allDay: false,
		start,
		end:
			end && end > start
				? end
				: new Date(start.getTime() + DEFAULT_DURATION_MS),
	};
}

/** `dd/mm/yyyy` of a stored event date. */
export function formatDay(value: Date | string | null | undefined) {
	const day = toDayString(value);
	if (!day) return null;
	const [year, month, date] = day.split("-");
	return `${date}/${month}/${year}`;
}

// ---------------------------------------------------------------------------
// Calendar view entries
// ---------------------------------------------------------------------------

export type CalendarEntryKind = "main" | "optional";

/** A plain FullCalendar event input: serialisable, built on the server. */
export interface CalendarEntry {
	id: string;
	groupId: string;
	title: string;
	start: string;
	allDay: true;
	url: string;
	extendedProps: {
		eventId: string;
		kind: CalendarEntryKind;
		time: string | null;
		isMemberOnly: boolean;
		isPast: boolean;
	};
}

/**
 * The entries an event shows in the calendar view: one on its date and, when
 * it has an optional date, a second one there. Every entry is all-day so the
 * month grid stays compact; the start time is shown in the entry's text.
 * An event is past once its main date is before today (Italian time).
 */
export function toCalendarEntries(
	event: CalendarEventSource,
	now: Date = new Date(),
): CalendarEntry[] {
	const day = toDayString(event.eventDate);
	if (!day) return [];
	const today = new TZDate(now, EVENT_TIME_ZONE);
	const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
	const common = {
		groupId: event.id,
		title: event.title,
		allDay: true as const,
		url: `/events/${event.id}`,
	};
	const props = {
		eventId: event.id,
		time: formatTime(event.startTime),
		isMemberOnly: Boolean(event.isMemberOnly),
		isPast: day < todayString,
	};
	const entries: CalendarEntry[] = [
		{
			...common,
			id: `${event.id}:main`,
			start: day,
			extendedProps: { ...props, kind: "main" },
		},
	];
	const optionalDay = toDayString(event.optionalDate);
	if (optionalDay && optionalDay !== day) {
		entries.push({
			...common,
			id: `${event.id}:optional`,
			start: optionalDay,
			extendedProps: { ...props, kind: "optional" },
		});
	}
	return entries;
}

// ---------------------------------------------------------------------------
// Plain-text description
// ---------------------------------------------------------------------------

const ENTITIES: Record<string, string> = {
	amp: "&",
	lt: "<",
	gt: ">",
	quot: '"',
	apos: "'",
	nbsp: " ",
};

/** The event description (HTML from the editor) as plain text. */
export function htmlToText(html: string | null | undefined) {
	if (!html) return "";
	return (
		html
			// The editor wraps each list item's text in a <p>: one break, not two.
			.replace(/<\/\s*p\s*>(?=\s*<\/\s*li\s*>)/gi, "")
			.replace(/<\s*br\s*\/?>/gi, "\n")
			.replace(/<\/\s*(p|div|li|h[1-6])\s*>/gi, "\n")
			.replace(/<[^>]*>/g, "")
			.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (entity, code: string) => {
				if (code[0] === "#") {
					const value =
						code[1] === "x" || code[1] === "X"
							? Number.parseInt(code.slice(2), 16)
							: Number.parseInt(code.slice(1), 10);
					return Number.isFinite(value) ? String.fromCodePoint(value) : entity;
				}
				return ENTITIES[code.toLowerCase()] ?? entity;
			})
			.replace(/[ \t]+\n/g, "\n")
			.replace(/\n{3,}/g, "\n\n")
			.trim()
	);
}

/** The title an exported entry gets: member-only events say so. */
export function exportTitle(
	event: CalendarEventSource,
	labels: CalendarLabels,
) {
	return event.isMemberOnly
		? `${event.title} (${labels.membersOnly})`
		: event.title;
}

/**
 * The description an exported entry gets: the optional date when there is
 * one, the event text, and a link back to the event page.
 */
export function exportDescription(
	event: CalendarEventSource,
	labels: CalendarLabels,
	siteUrl: string,
	maxTextLength = Number.POSITIVE_INFINITY,
) {
	const parts: string[] = [];
	const optional = formatDay(event.optionalDate);
	if (
		optional &&
		toDayString(event.optionalDate) !== toDayString(event.eventDate)
	) {
		parts.push(`${labels.optionalDate}: ${optional}`);
	}
	let text = htmlToText(event.description);
	if (text.length > maxTextLength) {
		text = `${text.slice(0, maxTextLength).trimEnd()}…`;
	}
	if (text) parts.push(text);
	parts.push(eventPageUrl(siteUrl, event.id));
	return parts.join("\n\n");
}

export function eventPageUrl(siteUrl: string, eventId: string) {
	return new URL(`/events/${eventId}`, siteUrl).toString();
}

// ---------------------------------------------------------------------------
// iCalendar (RFC 5545)
// ---------------------------------------------------------------------------

/** Escapes a TEXT value: backslash, semicolon, comma and newlines. */
export function escapeIcsText(value: string) {
	return value
		.replace(/\\/g, "\\\\")
		.replace(/;/g, "\\;")
		.replace(/,/g, "\\,")
		.replace(/\r\n|\r|\n/g, "\\n");
}

/**
 * Folds a content line at 75 octets, as RFC 5545 requires, without splitting
 * a UTF-8 character: continuation lines start with a space.
 */
export function foldIcsLine(line: string) {
	const encoder = new TextEncoder();
	if (encoder.encode(line).length <= 75) return line;
	const chunks: string[] = [];
	let current = "";
	let currentBytes = 0;
	// The first line holds 75 octets, the others 74 plus the leading space.
	let limit = 75;
	for (const char of line) {
		const bytes = encoder.encode(char).length;
		if (currentBytes + bytes > limit) {
			chunks.push(current);
			current = "";
			currentBytes = 0;
			limit = 74;
		}
		current += char;
		currentBytes += bytes;
	}
	chunks.push(current);
	return chunks.join("\r\n ");
}

/** `yyyymmddThhmmssZ` */
function icsDateTime(date: Date) {
	return date
		.toISOString()
		.replace(/[-:]/g, "")
		.replace(/\.\d{3}/, "");
}

/** `yyyymmdd` */
function icsDate(day: string) {
	return day.replace(/-/g, "");
}

export function eventUid(eventId: string) {
	return `event-${eventId}@${UID_DOMAIN}`;
}

/** The VEVENT lines of one event (unfolded), or none if its date is invalid. */
export function buildIcsEventLines(
	event: CalendarEventSource,
	options: { siteUrl: string; labels: CalendarLabels; now?: Date },
) {
	const timing = getEventTiming(event);
	if (!timing) return [];
	const stamp = event.updatedAt
		? new Date(event.updatedAt)
		: (options.now ?? new Date());
	const lines = [
		"BEGIN:VEVENT",
		`UID:${eventUid(event.id)}`,
		`DTSTAMP:${icsDateTime(stamp)}`,
		`LAST-MODIFIED:${icsDateTime(stamp)}`,
	];
	if (timing.allDay) {
		lines.push(
			`DTSTART;VALUE=DATE:${icsDate(timing.day)}`,
			`DTEND;VALUE=DATE:${icsDate(timing.endDay)}`,
		);
	} else {
		lines.push(
			`DTSTART:${icsDateTime(timing.start)}`,
			`DTEND:${icsDateTime(timing.end)}`,
		);
	}
	lines.push(`SUMMARY:${escapeIcsText(exportTitle(event, options.labels))}`);
	lines.push(
		`DESCRIPTION:${escapeIcsText(exportDescription(event, options.labels, options.siteUrl))}`,
	);
	if (event.location?.trim()) {
		lines.push(`LOCATION:${escapeIcsText(event.location.trim())}`);
	}
	lines.push(`URL:${eventPageUrl(options.siteUrl, event.id)}`, "END:VEVENT");
	return lines;
}

/**
 * A whole VCALENDAR: one event for the per-event file, all of them for the
 * feed. `name` and `refreshHours` only make sense for the feed.
 */
export function buildIcsCalendar(
	events: CalendarEventSource[],
	options: {
		siteUrl: string;
		labels: CalendarLabels;
		name?: string;
		refreshHours?: number;
		now?: Date;
	},
) {
	const lines = [
		"BEGIN:VCALENDAR",
		"VERSION:2.0",
		"PRODID:-//Volo Libero Montegrappa//Events//IT",
		"CALSCALE:GREGORIAN",
		"METHOD:PUBLISH",
	];
	if (options.name) {
		lines.push(
			`X-WR-CALNAME:${escapeIcsText(options.name)}`,
			`NAME:${escapeIcsText(options.name)}`,
			`X-WR-TIMEZONE:${EVENT_TIME_ZONE}`,
		);
	}
	if (options.refreshHours) {
		lines.push(
			`REFRESH-INTERVAL;VALUE=DURATION:PT${options.refreshHours}H`,
			`X-PUBLISHED-TTL:PT${options.refreshHours}H`,
		);
	}
	for (const event of events) {
		lines.push(...buildIcsEventLines(event, options));
	}
	lines.push("END:VCALENDAR");
	return `${lines.map(foldIcsLine).join("\r\n")}\r\n`;
}

// ---------------------------------------------------------------------------
// "Add to calendar" links
// ---------------------------------------------------------------------------

/**
 * Description length kept in the Google / Outlook links: the full text would
 * make URLs that browsers and the services cut off. The link back to the
 * event page is always included.
 */
const LINK_DESCRIPTION_LENGTH = 600;

export function googleCalendarUrl(
	event: CalendarEventSource,
	options: { siteUrl: string; labels: CalendarLabels },
) {
	const timing = getEventTiming(event);
	if (!timing) return null;
	const dates = timing.allDay
		? `${icsDate(timing.day)}/${icsDate(timing.endDay)}`
		: `${icsDateTime(timing.start)}/${icsDateTime(timing.end)}`;
	const params = new URLSearchParams({
		action: "TEMPLATE",
		text: exportTitle(event, options.labels),
		dates,
		details: exportDescription(
			event,
			options.labels,
			options.siteUrl,
			LINK_DESCRIPTION_LENGTH,
		),
		ctz: EVENT_TIME_ZONE,
	});
	if (event.location?.trim()) params.set("location", event.location.trim());
	return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function outlookCalendarUrl(
	event: CalendarEventSource,
	options: { siteUrl: string; labels: CalendarLabels },
) {
	const timing = getEventTiming(event);
	if (!timing) return null;
	const params = new URLSearchParams({
		path: "/calendar/action/compose",
		rru: "addevent",
		subject: exportTitle(event, options.labels),
		body: exportDescription(
			event,
			options.labels,
			options.siteUrl,
			LINK_DESCRIPTION_LENGTH,
		),
	});
	if (timing.allDay) {
		params.set("startdt", timing.day);
		params.set("enddt", timing.endDay);
		params.set("allday", "true");
	} else {
		params.set("startdt", timing.start.toISOString());
		params.set("enddt", timing.end.toISOString());
		params.set("allday", "false");
	}
	if (event.location?.trim()) params.set("location", event.location.trim());
	return `https://outlook.live.com/calendar/0/action/compose?${params.toString()}`;
}

// ---------------------------------------------------------------------------
// Subscription
// ---------------------------------------------------------------------------

export const EVENTS_FEED_PATH = "/api/events/calendar.ics";

/** The links that subscribe a calendar app to the feed of all events. */
export function subscriptionUrls(siteUrl: string, calendarName: string) {
	const https = new URL(EVENTS_FEED_PATH, siteUrl).toString();
	const webcal = https.replace(/^https?:/, "webcal:");
	return {
		https,
		webcal,
		google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`,
		outlook: `https://outlook.live.com/calendar/0/addfromweb?${new URLSearchParams(
			{ url: https, name: calendarName },
		).toString()}`,
	};
}
