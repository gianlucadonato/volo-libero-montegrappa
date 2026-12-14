import Boom from "@hapi/boom";
import { env } from "@/env";
import APIErrorResponse from "@/helpers/APIErrorResponse";
import { buildIcsCalendar } from "@/lib/event-calendar";
import { exportCalendarLabels } from "@/lib/event-calendar-labels";
import { slugify } from "@/lib/slug";
import { IdParamsSchema } from "@/schemas";
import { findCalendarEvent } from "@/store/events";

/**
 * /events/{id}/ics
 * @description Download one event as an iCalendar (.ics) file, to add it to any calendar app. Public, like the event page.
 * @pathParams IdParamsSchema
 * @openapi
 */
export async function GET(
	_request: Request,
	{ params }: { params: Promise<{ id: string }> },
) {
	try {
		const { id } = IdParamsSchema.parse(await params);
		const event = await findCalendarEvent(id);
		if (!event) {
			return APIErrorResponse(Boom.notFound("Event not found"));
		}

		const body = buildIcsCalendar([event], {
			siteUrl: env.NEXT_PUBLIC_APP_URL,
			labels: await exportCalendarLabels(),
		});
		const filename = `${slugify(event.title) || "event"}.ics`;

		return new Response(body, {
			headers: {
				"Content-Type": "text/calendar; charset=utf-8",
				"Content-Disposition": `attachment; filename="${filename}"`,
				"Cache-Control": "no-store",
			},
		});
	} catch (error) {
		return APIErrorResponse(error);
	}
}
