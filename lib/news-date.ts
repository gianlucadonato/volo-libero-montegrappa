/**
 * When a news came out, in Italy. News written here are stored at midnight UTC
 * of their day, the ones from the old website at their exact time: the Italian
 * day is right for both, wherever the server or the visitor is.
 */
const timeZone = "Europe/Rome";

/** "28 aprile 2024". */
export const formatNewsDay = (date: Date, locale: string) =>
	new Intl.DateTimeFormat(locale, {
		day: "numeric",
		month: "long",
		year: "numeric",
		timeZone,
	}).format(date);

export const newsYear = (date: Date) =>
	Number(
		new Intl.DateTimeFormat("en", { year: "numeric", timeZone }).format(date),
	);
