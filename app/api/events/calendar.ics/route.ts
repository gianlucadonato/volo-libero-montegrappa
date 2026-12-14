import { createHash } from "node:crypto";
import { siteConfig } from "@/config/site";
import { env } from "@/env";
import APIErrorResponse from "@/helpers/APIErrorResponse";
import { buildIcsCalendar } from "@/lib/event-calendar";
import { exportCalendarLabels } from "@/lib/event-calendar-labels";
import { findCalendarEvents } from "@/store/events";

/** How often calendar apps are asked to refresh (Google decides on its own). */
const REFRESH_HOURS = 6;

/**
 * /events/calendar.ics
 * @description Subscribable iCalendar feed with every club event. Public: calendar apps fetch it without a session.
 * @openapi
 */
export async function GET(request: Request) {
	try {
		const events = await findCalendarEvents();
		const body = buildIcsCalendar(events, {
			siteUrl: env.NEXT_PUBLIC_APP_URL,
			labels: await exportCalendarLabels(),
			name: siteConfig.name,
			refreshHours: REFRESH_HOURS,
		});

		// Hash of the body rather than of the latest update: a deleted event
		// changes the feed without touching any updatedAt.
		const etag = `"${createHash("sha1").update(body).digest("base64url")}"`;
		const headers = {
			"Content-Type": "text/calendar; charset=utf-8",
			"Content-Disposition": 'inline; filename="calendar.ics"',
			"Cache-Control": "public, max-age=900",
			ETag: etag,
		};

		const ifNoneMatch = request.headers.get("if-none-match");
		if (ifNoneMatch?.split(",").some((tag) => tag.trim() === etag)) {
			return new Response(null, { status: 304, headers });
		}
		return new Response(body, { headers });
	} catch (error) {
		return APIErrorResponse(error);
	}
}
