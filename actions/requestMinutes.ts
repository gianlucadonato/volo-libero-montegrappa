"use server";

import type { z } from "zod";
import { sendMinutesRequestEmail } from "@/emails/sendMinutesRequestEmail";
import { logger } from "@/lib/logger";
import { getSessionUser } from "@/lib/session";
import { MinutesRequestSchema } from "@/schemas";
import { getSocio } from "@/store/user";

type Refusal = { status: "unauthorized" | "not_member" };

/** The logged-in member asking, or why they may not. */
async function requester() {
	const user = await getSessionUser();
	if (!user) return { status: "unauthorized" } as const;
	const socio = await getSocio(user.id);
	if (!socio) return { status: "not_member" } as const;
	return {
		status: "ok",
		userId: socio.id,
		name: `${socio.firstName ?? ""} ${socio.lastName ?? ""}`.trim(),
		email: socio.email,
	} as const;
}

/**
 * What the "request the minutes" button should open. Asked on click rather than
 * at render, so it is right straight after signing in from the modal.
 */
export async function getMinutesRequestAccess(): Promise<
	Refusal | { status: "ok"; name: string; email: string }
> {
	const result = await requester();
	if (result.status !== "ok") return result;
	return { status: "ok", name: result.name, email: result.email };
}

/**
 * Emails the club secretary a member's request for the minutes of a meeting.
 * The member's name and address come from their account, never from the form.
 */
export async function requestMinutes(
	input: z.infer<typeof MinutesRequestSchema>,
): Promise<Refusal | { status: "success" | "invalid" | "error" }> {
	const log = logger.child({ action: "requestMinutes" });
	try {
		const member = await requester();
		if (member.status !== "ok") {
			log.info({ reason: member.status }, "minutes: request refused");
			return member;
		}
		const parsed = MinutesRequestSchema.safeParse(input);
		if (!parsed.success) return { status: "invalid" };

		const { error } = await sendMinutesRequestEmail({
			name: member.name,
			email: member.email,
			meetingDate: parsed.data.meetingDate,
			notes: parsed.data.notes,
		});
		// Already logged by sendMail; here the member has to know it did not leave.
		if (error) return { status: "error" };

		log.info({ userId: member.userId }, "minutes: request sent");
		return { status: "success" };
	} catch (error) {
		log.error({ err: error }, "minutes: request failed");
		return { status: "error" };
	}
}
