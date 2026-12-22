"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";

const UserIdSchema = z.string().min(1);

/**
 * Everything that ties a user to the club's records, by `User` relation. Only
 * the login records (accounts, sessions) are left out: they go with the user.
 * A relation added to `User` must be added here too, or a hard delete could
 * cascade through it (XC data does) or fail on it (payments are RESTRICT).
 */
const RECORD_RELATIONS = {
	memberships: true,
	payments: true,
	paymentsAdded: true,
	coupons: true,
	registrations: true,
	eventsCreated: true,
	newsCreated: true,
	albumsCreated: true,
	xcEnrollments: true,
	xcSubmissions: true,
	xcReviewedSubmissions: true,
	xcProgresses: true,
} as const;

export type DeleteUserResult =
	/** No records at all: the user is gone, with their accounts and sessions. */
	| { status: "deleted" }
	/** Has records: soft-deleted (`deletedAt`), sessions ended. Restorable. */
	| { status: "deactivated" }
	| {
			error: true;
			message: "forbidden" | "invalid_user" | "not_found" | "self" | "failed";
	  };

/**
 * Deletes a user, as an admin. A user with no records is removed for good; one
 * with payments, memberships, flights or anything else is soft-deleted instead,
 * so the club's records keep their owner. Either way the user is logged out and
 * cannot sign in again (see the session hook in `auth.ts`).
 */
export async function deleteUser(userId: string): Promise<DeleteUserResult> {
	const admin = await getSessionUser();
	if (admin?.role !== "ADMIN") {
		return { error: true, message: "forbidden" };
	}
	const parsed = UserIdSchema.safeParse(userId);
	if (!parsed.success) return { error: true, message: "invalid_user" };
	const id = parsed.data;
	if (id === admin.id) return { error: true, message: "self" };

	const log = logger.child({
		action: "deleteUser",
		userId: id,
		adminId: admin.id,
	});
	try {
		const result = await prisma.$transaction(async (tx) => {
			// Locked, so a payment granted meanwhile cannot slip in between the
			// count and the delete (grantMembership locks the same row).
			const locked = await tx.$queryRaw<{ id: string }[]>`
				SELECT id FROM users WHERE id = ${id} FOR UPDATE`;
			if (locked.length === 0) return null;

			const user = await tx.user.findUniqueOrThrow({
				where: { id },
				select: { _count: { select: RECORD_RELATIONS } },
			});
			const hasRecords = Object.values(user._count).some((n) => n > 0);

			if (!hasRecords) {
				await tx.user.delete({ where: { id } });
				return { status: "deleted" as const };
			}
			await tx.user.update({ where: { id }, data: { deletedAt: new Date() } });
			await tx.session.deleteMany({ where: { userId: id } });
			return { status: "deactivated" as const };
		});

		if (!result) return { error: true, message: "not_found" };
		log.info({ status: result.status }, "admin: user deleted");
		revalidatePath("/admin/users");
		return result;
	} catch (error) {
		log.error({ err: error }, "admin: deleting a user failed");
		return { error: true, message: "failed" };
	}
}

export type RestoreUserResult =
	| { status: "restored" }
	| {
			error: true;
			message: "forbidden" | "invalid_user" | "not_found" | "failed";
	  };

/** Undoes a soft delete: the user can sign in again. */
export async function restoreUser(userId: string): Promise<RestoreUserResult> {
	const admin = await getSessionUser();
	if (admin?.role !== "ADMIN") {
		return { error: true, message: "forbidden" };
	}
	const parsed = UserIdSchema.safeParse(userId);
	if (!parsed.success) return { error: true, message: "invalid_user" };
	const id = parsed.data;

	const log = logger.child({
		action: "restoreUser",
		userId: id,
		adminId: admin.id,
	});
	try {
		const { count } = await prisma.user.updateMany({
			where: { id, deletedAt: { not: null } },
			data: { deletedAt: null },
		});
		if (count === 0) return { error: true, message: "not_found" };
		log.info("admin: user restored");
		revalidatePath("/admin/users");
		return { status: "restored" };
	} catch (error) {
		log.error({ err: error }, "admin: restoring a user failed");
		return { error: true, message: "failed" };
	}
}
