import { toDayString } from "@/lib/event-calendar";

/**
 * Display helpers shared by the event cards, the event page and the form.
 * Pure and client-safe.
 *
 * Event dates are stored at UTC midnight of the day, so they are always
 * formatted in UTC: in any other zone the day could shift.
 */

type EventDates = {
	eventDate: Date | string;
	optionalDate?: Date | string | null;
};

const dayFormat = (locale: string, options: Intl.DateTimeFormatOptions) =>
	new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });

/** "domenica 28 aprile 2024". */
export function formatEventDay(date: Date | string, locale: string): string {
	return dayFormat(locale, {
		weekday: "long",
		day: "numeric",
		month: "long",
		year: "numeric",
	}).format(new Date(date));
}

/** "28 aprile 2024". */
export function formatEventDayShort(
	date: Date | string,
	locale: string,
): string {
	return dayFormat(locale, {
		day: "numeric",
		month: "long",
		year: "numeric",
	}).format(new Date(date));
}

/** The pieces of the date tile on a card: "28", "apr", "2024". */
export function eventDateParts(date: Date | string, locale: string) {
	const value = new Date(date);
	return {
		day: dayFormat(locale, { day: "numeric" }).format(value),
		month: dayFormat(locale, { month: "short" }).format(value).replace(".", ""),
		year: dayFormat(locale, { year: "numeric" }).format(value),
	};
}

/** Today in Italy as yyyy-mm-dd, the zone the club's events happen in. */
function todayInItaly(): string {
	// en-CA formats as yyyy-mm-dd.
	return new Intl.DateTimeFormat("en-CA", {
		timeZone: "Europe/Rome",
	}).format(new Date());
}

/**
 * An event is past once its last day is over in Italy: an event today is
 * still upcoming. The optional date counts, as it may be a second or a backup
 * day.
 */
export function isEventPast(event: EventDates): boolean {
	const last = [event.eventDate, event.optionalDate]
		.map((date) => toDayString(date))
		.filter((day): day is string => Boolean(day))
		.sort()
		.at(-1);
	return last ? last < todayInItaly() : false;
}

/** Prices are stored in cents; whole euros drop the decimals. */
export function formatEventPrice(cents: number, locale: string): string {
	return new Intl.NumberFormat(locale, {
		style: "currency",
		currency: "EUR",
		minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
	}).format(cents / 100);
}

/**
 * A Google Maps link for an event's location: a pin on the coordinates of a
 * place picked from the suggestions, or a search for text typed by hand.
 */
export function mapsUrl(place: string | { lat: number; lon: number }) {
	const query =
		typeof place === "string" ? place.trim() : `${place.lat},${place.lon}`;
	return query
		? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
		: "";
}

/** How a picked place is written in the event: its name, then its town. */
export function placeName(place: { label: string; city: string }) {
	return place.city ? `${place.label}, ${place.city}` : place.label;
}
