/**
 * The /events page state that lives in the URL, so a calendar view can be
 * shared and the back button works: `?view=calendar&mode=month&date=2026-06`.
 * `mode` is `month`, `year` or `agenda` (the year's events as a list).
 * Anything missing or malformed falls back to the default rather than failing.
 */

export type EventsView = "list" | "calendar";
export type CalendarMode = "month" | "year" | "agenda";

const CALENDAR_MODES: readonly CalendarMode[] = ["month", "year", "agenda"];

export interface EventsViewState {
	view: EventsView;
	mode: CalendarMode;
	/** `yyyy-mm` the calendar opens on, or null for the current month. */
	date: string | null;
}

type SearchParamValue = string | string[] | undefined;

function first(value: SearchParamValue) {
	return Array.isArray(value) ? value[0] : value;
}

/** `yyyy-mm` with a real month, or null. */
export function parseMonth(value: SearchParamValue) {
	const raw = first(value);
	const match = raw?.match(/^(\d{4})-(\d{2})$/);
	if (!match) return null;
	const month = Number(match[2]);
	return month >= 1 && month <= 12 ? (raw ?? null) : null;
}

/** `yyyy-mm-dd` that is a real day, or null. */
export function parseDay(value: SearchParamValue) {
	const raw = first(value);
	const match = raw?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
	if (!match) return null;
	const date = new Date(`${raw}T00:00:00Z`);
	return !Number.isNaN(date.getTime()) &&
		date.toISOString().slice(0, 10) === raw
		? raw
		: null;
}

export function parseEventsView(params: {
	view?: SearchParamValue;
	mode?: SearchParamValue;
	date?: SearchParamValue;
}): EventsViewState {
	return {
		view: first(params.view) === "calendar" ? "calendar" : "list",
		mode: CALENDAR_MODES.find((mode) => mode === first(params.mode)) ?? "month",
		date: parseMonth(params.date),
	};
}

/** The /events URL of a calendar state. */
export function calendarHref(mode: CalendarMode, date?: string | null) {
	const params = new URLSearchParams({ view: "calendar", mode });
	if (date) params.set("date", date);
	return `/events?${params.toString()}`;
}

/** Where `/events/new` was opened from, to go back there after saving. */
export const FROM_CALENDAR = "calendar";
