"use client";

import type {
	DateClickInfo,
	DatesSetInfo,
	EventClickInfo,
	EventDisplayInfo,
} from "@fullcalendar/react";
import itLocale from "@fullcalendar/react/locales/it";
import { Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useMemo } from "react";
import { EventCalendar } from "@/components/event-calendar";
import type { CalendarEntry } from "@/lib/event-calendar";
import {
	type CalendarMode,
	calendarHref,
	FROM_CALENDAR,
} from "@/lib/events-view";
import { cn } from "@/lib/utils";

const VIEW_OF_MODE: Record<CalendarMode, string> = {
	month: "dayGridMonth",
	year: "multiMonthYear",
	// A year rather than a month: the club has a handful of events a year, so
	// a month's list would often be empty.
	agenda: "listYear",
};
const MODE_OF_VIEW = Object.fromEntries(
	Object.entries(VIEW_OF_MODE).map(([mode, view]) => [view, mode]),
) as Record<string, CalendarMode>;
const AVAILABLE_VIEWS = Object.values(VIEW_OF_MODE);

// FullCalendar lists days oldest first with no option to reverse, so the
// agenda flips the day container visually (newest on top). Two quirks:
// FullCalendar's own stylesheet is unlayered and beats Tailwind utilities, so
// the direction needs `!`; and view classes are added to the generic ones, not
// swapped in, so each day's bottom divider is cancelled and a top one drawn
// instead (except on the newest day, now first).
const AGENDA_NEWEST_FIRST = {
	list: {
		listDaysClass: "flex-col-reverse!",
		listDayClass: (info: { isLast: boolean }) =>
			cn("border-b-0!", !info.isLast && "border-t"),
	},
};

export interface EventsCalendarProps {
	entries: CalendarEntry[];
	mode: CalendarMode;
	/** `yyyy-mm` to open on, or null for today. */
	date: string | null;
	isAdmin: boolean;
}

function pad(value: number) {
	return String(value).padStart(2, "0");
}

export default function EventsCalendarView({
	entries,
	mode,
	date,
	isAdmin,
}: EventsCalendarProps) {
	const t = useTranslations("EventCalendar");
	const locale = useLocale();
	const router = useRouter();

	// Optional dates are drawn as an outline, past events are faded, as in the
	// list view.
	const events = useMemo(
		() =>
			entries.map((entry) => ({
				...entry,
				className: cn(
					entry.extendedProps.kind === "optional" &&
						"border-dashed! border-primary! bg-background!",
					entry.extendedProps.isPast && "opacity-60",
				),
				// Only set when needed: an explicit undefined wipes the theme's
				// contrast color and leaves the text unreadable.
				...(entry.extendedProps.kind === "optional" && {
					contrastColor: "var(--primary)",
				}),
			})),
		[entries],
	);

	// Keep the URL in step with what is on screen, without a server round trip.
	const handleDatesSet = useCallback((info: DatesSetInfo) => {
		const start = info.view.currentStart;
		const nextMode = MODE_OF_VIEW[info.view.type] ?? "month";
		const href = calendarHref(
			nextMode,
			`${start.getFullYear()}-${pad(start.getMonth() + 1)}`,
		);
		if (`${window.location.pathname}${window.location.search}` !== href) {
			window.history.replaceState(window.history.state, "", href);
		}
	}, []);

	const handleEventClick = useCallback(
		(info: EventClickInfo) => {
			info.jsEvent.preventDefault();
			if (info.event.url) router.push(info.event.url);
		},
		[router],
	);

	const handleDateClick = useCallback(
		(info: DateClickInfo) => {
			const params = new URLSearchParams({
				date: info.dateStr.slice(0, 10),
				from: FROM_CALENDAR,
			});
			router.push(`/events/new?${params.toString()}`);
		},
		[router],
	);

	const renderEvent = useCallback(
		(info: EventDisplayInfo) => {
			const { kind, time, isMemberOnly } = info.event
				.extendedProps as CalendarEntry["extendedProps"];
			const label = [
				info.event.title,
				kind === "optional" ? t("optional_date") : null,
				isMemberOnly ? t("members_only") : null,
			]
				.filter(Boolean)
				.join(" · ");
			// Grid cells are narrow: one truncated line, and no time on phones
			// so the title shows. The agenda has room for both, wrapped.
			const isAgenda = info.view.type === VIEW_OF_MODE.agenda;
			return (
				<span
					className={cn(
						"flex min-w-0 gap-1 px-1",
						isAgenda ? "items-baseline" : "items-center overflow-hidden",
					)}
					title={label}
				>
					{isMemberOnly && <Lock aria-hidden className="size-3 shrink-0" />}
					{time && kind === "main" && (
						<span
							className={cn(
								"shrink-0 font-bold",
								!isAgenda && "hidden sm:inline",
							)}
						>
							{time}
						</span>
					)}
					<span className={isAgenda ? "whitespace-normal" : "truncate"}>
						{info.event.title}
					</span>
					<span className="sr-only">{label}</span>
				</span>
			);
		},
		[t],
	);

	return (
		<EventCalendar
			className="mx-auto mb-12 max-w-7xl"
			// The toolbar sticks below the site's fixed navbar (h-18) while the
			// page scrolls. FullCalendar's own sticky weekday row would stick at
			// the very top, under the navbar, so it is turned off.
			toolbarClassName="sticky top-18 z-30 rounded-t-lg border-b bg-background"
			tableHeaderSticky={false}
			views={AGENDA_NEWEST_FIRST}
			availableViews={AVAILABLE_VIEWS}
			initialView={VIEW_OF_MODE[mode]}
			initialDate={date ? `${date}-01` : undefined}
			locale={locale === "it" ? itLocale : undefined}
			firstDay={1}
			height="auto"
			dayMaxEvents={3}
			events={events}
			eventContent={renderEvent}
			eventClick={handleEventClick}
			dateClick={isAdmin ? handleDateClick : undefined}
			datesSet={handleDatesSet}
		/>
	);
}
