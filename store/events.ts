import { prisma } from "@/lib/prisma";

/** The event fields that calendar exports (`.ics`, links) need. */
const calendarSelect = {
	id: true,
	title: true,
	description: true,
	eventDate: true,
	optionalDate: true,
	startTime: true,
	endTime: true,
	location: true,
	isMemberOnly: true,
	updatedAt: true,
} as const;

/** Every event, oldest first, for the subscribable calendar feed. */
export function findCalendarEvents() {
	return prisma.event.findMany({
		select: calendarSelect,
		orderBy: { eventDate: "asc" },
	});
}

/** One event for its `.ics` file, or null. */
export function findCalendarEvent(id: string) {
	return prisma.event.findUnique({ where: { id }, select: calendarSelect });
}
