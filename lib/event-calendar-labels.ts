import { getTranslations } from "next-intl/server";
import { defaultLocale } from "@/i18n/config";
import type { CalendarLabels } from "@/lib/event-calendar";

/**
 * Labels for exported calendars. Always in the club's language: the feed is
 * fetched by calendar apps, which send no locale cookie, and the per-event
 * file must say the same thing as the feed.
 */
export async function exportCalendarLabels(): Promise<CalendarLabels> {
	const t = await getTranslations({
		locale: defaultLocale,
		namespace: "EventCalendar",
	});
	return { optionalDate: t("optional_date"), membersOnly: t("members_only") };
}
