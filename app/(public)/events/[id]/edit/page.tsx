import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import getEventById from "@/actions/getEventById";
import { DashboardHeader } from "@/components/dashboard/header";
import { EventForm } from "@/components/forms/event-form";
import Spinner from "@/components/Spinner";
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
	const t = await getTranslations("NewEventPage");
	const event = await getEventById(id);
	if (!event) {
		return (
			<div className="flex min-h-screen items-center justify-center">
				<Spinner />
			</div>
		);
	}

	return (
		<div className="container mt-10">
			<DashboardHeader
				heading={t("header_title_edit")}
				text={t("header_description_edit")}
			/>
			<div className="mt-4 flex flex-col gap-5">
				<EventForm event={event} />
			</div>
		</div>
	);
}
