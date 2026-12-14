"use client";

import dynamic from "next/dynamic";
import type { EventsCalendarProps } from "@/components/events/EventsCalendarView";
import { Skeleton } from "@/components/ui/skeleton";

// Client-only and loaded on demand: the list view never ships FullCalendar,
// and the calendar's "today" is the visitor's, not the server's.
const EventsCalendarView = dynamic(
	() => import("@/components/events/EventsCalendarView"),
	{
		ssr: false,
		loading: () => (
			<Skeleton className="mx-auto mb-12 h-[640px] w-full max-w-7xl rounded-lg" />
		),
	},
);

export default function EventsCalendar(props: EventsCalendarProps) {
	return <EventsCalendarView {...props} />;
}
