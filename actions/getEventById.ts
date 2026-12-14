import { cache } from "react";
import { prisma } from "@/lib/prisma";

// Cached per request: the event page and its metadata both load the event.
const getEventById = cache(async (id?: string | null) => {
	if (!id?.trim()) {
		return null;
	}

	const event = await prisma.event.findUnique({
		where: { id },
		include: {
			registrations: {
				include: {
					user: {
						select: { id: true, email: true, firstName: true, lastName: true },
					},
				},
			},
		},
	});
	return event;
});

export default getEventById;
