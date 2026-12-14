"use server";

import type { z } from "zod";
import { profileDateColumns } from "@/lib/italian-date";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { UserFormSchema } from "@/schemas";

type FormData = z.infer<typeof UserFormSchema>;

export default async function updateUser(id: string, payload: FormData) {
	const currentUser = await getSessionUser();
	if (!currentUser) {
		return { error: "Unauthenticated", status: 401 };
	}
	if (currentUser.id !== id && currentUser.role !== "ADMIN") {
		return { error: "Unauthorized", status: 403 };
	}

	try {
		const data = UserFormSchema.parse(payload);
		// The form's dd/mm/yyyy fields are stored in the date columns (#189).
		const { dateOfBirth, vdsReleaseDate, medicalExamValidDate, ...rest } = data;
		const user = await prisma.user.update({
			where: { id },
			data: { ...rest, ...profileDateColumns(data) },
			// Sent back to the browser: never the password hash.
			omit: { password: true },
		});
		logger.info(
			{
				userId: id,
				updatedBy: currentUser.id,
				// Field names only: the values are personal data.
				fields: Object.keys(data),
			},
			"users: profile updated",
		);
		return { success: true, data: user };
	} catch (err) {
		// Returned to the client rather than thrown, so nothing else logs it.
		logger.error(
			{ err, userId: id, updatedBy: currentUser.id },
			"users: profile update failed",
		);
		return {
			success: false,
			error: "Failed to update user",
			message: err instanceof Error ? err.message : "Unknown error",
		};
	}
}
