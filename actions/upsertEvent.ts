"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import type { z } from "zod";
import { sanitizeEditorHtml } from "@/lib/editor-html";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { announceEvent } from "@/lib/telegram";
import type { EventSchema } from "@/schemas";

type FormData = z.infer<typeof EventSchema>;

const formatData = (data: FormData) => ({
	...data,
	description: sanitizeEditorHtml(data.description),
	information: data.information && sanitizeEditorHtml(data.information),
	eventDate: new Date(data.eventDate),
	optionalDate: data.optionalDate ? new Date(data.optionalDate) : null,
	// Prisma skips undefined fields on update, so a removed cover must be an
	// explicit null to clear the column.
	imageUrl: data.imageUrl || null,
	price: (data.price || 0) * 100,
});

export default async function upsertEvent({
	announceOnTelegram = false,
	...data
}: FormData & { id?: string; announceOnTelegram?: boolean }) {
	const user = await getSessionUser();
	if (user?.role !== "ADMIN") {
		throw new Error("Unauthorized");
	}

	const event = data.id
		? await prisma.event.update({
				where: { id: data.id },
				data: formatData(data),
			})
		: await prisma.event.create({
				data: {
					...formatData(data),
					createdBy: user.id,
				},
			});

	logger.info(
		{ eventId: event.id, title: event.title, adminId: user.id },
		data.id ? "events: event updated" : "events: event created",
	);

	// Posted whenever the admin asks: on by default for a new event, off for an
	// edit, where turning it on posts the event again. It runs after the
	// response so the admin isn't kept waiting on Telegram, and announceEvent
	// never throws.
	if (announceOnTelegram) {
		after(() => announceEvent(event));
	}

	revalidatePath("/events");
	return event;
}
