import { isValid, parse } from "date-fns";

/**
 * Profile dates (birth, VDS release, medical exam) are stored as `dd/mm/yyyy`
 * strings until #189 turns them into real dates. Parses one strictly: two-digit
 * day and month, four-digit year, a day that exists. Anything else, such as the
 * literal "Invalid Date" or a half-filled mask like "12/05/20__", is `null`.
 *
 * Never use `new Date(value)` on these: it reads them as `mm/dd/yyyy`,
 * swapping day and month, or fails outright when the day is above 12.
 */
export function parseItalianDate(value: string | null | undefined) {
	if (!value || !/^\d{2}\/\d{2}\/\d{4}$/.test(value.trim())) return null;
	const date = parse(value.trim(), "dd/MM/yyyy", new Date(0));
	return isValid(date) ? date : null;
}

/** The stored value if it is a valid date, else "" (for a form field). */
export function italianDateOrEmpty(value: string | null | undefined) {
	return parseItalianDate(value) ? (value ?? "").trim() : "";
}
