import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import getEventById from "@/actions/getEventById";
import EventFormShell from "@/components/events/EventFormShell";
import { EventForm } from "@/components/forms/event-form";
import { constructMetadata, siteConfig } from "@/config/site";
import { getSessionUser } from "@/lib/session";

export const metadata = constructMetadata({
	title: `Modifica Evento - ${siteConfig.name}`,
	description: "Edit Event",
});

export default async function EditEventPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	// upsertEvent refuses non-admins anyway; without this check the form was
	// shown to anyone and saving failed with an unhandled error.
	const user = await getSessionUser();
	if (user?.role !== "ADMIN") notFound();

	const { id } = await params;
	const event = await getEventById(id);
	if (!event) notFound();

	const t = await getTranslations("NewEventPage");
	return (
		<EventFormShell
			backHref="/events"
			backLabel={t("back")}
			eyebrow={t("eyebrow")}
			title={t("header_title_edit")}
			description={event.title}
		>
			<EventForm event={event} />
		</EventFormShell>
	);
}
