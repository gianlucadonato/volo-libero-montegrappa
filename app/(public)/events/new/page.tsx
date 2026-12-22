import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import EventFormShell from "@/components/events/EventFormShell";
import { EventForm } from "@/components/forms/event-form";
import { constructMetadata, siteConfig } from "@/config/site";
import { FROM_CALENDAR, parseDay } from "@/lib/events-view";
import { getSessionUser } from "@/lib/session";

export const metadata = constructMetadata({
	title: `Nuovo Evento - ${siteConfig.name}`,
	description: "Create a new Event",
});

export default async function NewEventPage({
	searchParams,
}: {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	const user = await getSessionUser();
	if (user?.role !== "ADMIN") notFound();

	const params = await searchParams;
	const t = await getTranslations("NewEventPage");
	return (
		<EventFormShell
			backHref="/events"
			backLabel={t("back")}
			eyebrow={t("eyebrow")}
			title={t("header_title")}
			description={t("header_description")}
		>
			<EventForm
				defaultDate={parseDay(params.date) ?? undefined}
				returnToCalendar={params.from === FROM_CALENDAR}
			/>
		</EventFormShell>
	);
}
