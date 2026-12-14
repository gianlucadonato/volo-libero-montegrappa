"use client";

import { CalendarPlus, ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { env } from "@/env";
import {
	type CalendarEventSource,
	googleCalendarUrl,
	outlookCalendarUrl,
} from "@/lib/event-calendar";

/** Adds one event to the visitor's own calendar. */
export default function AddToCalendarMenu({
	event,
}: {
	event: CalendarEventSource;
}) {
	const t = useTranslations("EventCalendar");
	const links = useMemo(() => {
		const options = {
			siteUrl: env.NEXT_PUBLIC_APP_URL,
			labels: {
				optionalDate: t("optional_date"),
				membersOnly: t("members_only"),
			},
		};
		return {
			google: googleCalendarUrl(event, options),
			outlook: outlookCalendarUrl(event, options),
		};
	}, [event, t]);

	if (!links.google || !links.outlook) return null;

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button variant="outline" className="gap-2">
					<CalendarPlus className="size-4" />
					{t("add_to_calendar")}
					<ChevronDown className="size-4" />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="start">
				<DropdownMenuItem asChild>
					<a href={links.google} target="_blank" rel="noopener noreferrer">
						{t("google_calendar")}
					</a>
				</DropdownMenuItem>
				<DropdownMenuItem asChild>
					<a href={links.outlook} target="_blank" rel="noopener noreferrer">
						{t("outlook_calendar")}
					</a>
				</DropdownMenuItem>
				<DropdownMenuItem asChild>
					<a href={`/api/events/${event.id}/ics`} download>
						{t("ics_file")}
					</a>
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
