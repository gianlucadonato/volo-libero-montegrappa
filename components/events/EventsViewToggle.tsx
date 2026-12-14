"use client";

import { CalendarDays, LayoutGrid } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { EventsView } from "@/lib/events-view";

export default function EventsViewToggle({ view }: { view: EventsView }) {
	const t = useTranslations("EventCalendar");
	return (
		<ToggleGroup
			type="single"
			variant="outline"
			value={view}
			aria-label={t("view_label")}
		>
			<ToggleGroupItem value="list" asChild>
				<Link
					href="/events"
					aria-current={view === "list" ? "page" : undefined}
				>
					<LayoutGrid className="size-4" />
					{t("view_list")}
				</Link>
			</ToggleGroupItem>
			<ToggleGroupItem value="calendar" asChild>
				<Link
					href="/events?view=calendar"
					aria-current={view === "calendar" ? "page" : undefined}
				>
					<CalendarDays className="size-4" />
					{t("view_calendar")}
				</Link>
			</ToggleGroupItem>
		</ToggleGroup>
	);
}
