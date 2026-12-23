import { notFound } from "next/navigation";
import getEventById from "@/actions/getEventById";
import EventDetails from "@/components/EventDetails";
import { ogImage } from "@/config/og-images";
import { constructMetadata, siteConfig } from "@/config/site";
import { htmlToText } from "@/lib/event-calendar";

type Params = Promise<{ id: string }>;

// Link previews show a couple of lines at most.
const DESCRIPTION_LENGTH = 200;

function shareDescription(html: string) {
	const text = htmlToText(html).replace(/\s+/g, " ").trim();
	if (text.length <= DESCRIPTION_LENGTH) return text || undefined;
	return `${text.slice(0, DESCRIPTION_LENGTH - 1).trimEnd()}…`;
}

// WhatsApp, Facebook and Telegram build the shared-link preview from these
// tags, so the event's cover replaces the site's default image.
export async function generateMetadata({ params }: { params: Params }) {
	const { id } = await params;
	const event = await getEventById(id);
	if (!event)
		return constructMetadata({ title: `Eventi - ${siteConfig.name}` });
	return constructMetadata({
		title: `${event.title.trim()} - ${siteConfig.name}`,
		description: shareDescription(event.description),
		image: event.imageUrl || ogImage("events"),
		path: `/events/${event.id}`,
		type: "article",
	});
}

export default async function EventPage({ params }: { params: Params }) {
	const { id } = await params;
	const event = await getEventById(id);
	if (!event) notFound();

	return <EventDetails event={event} />;
}
