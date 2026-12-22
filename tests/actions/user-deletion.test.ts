import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/session", () => ({ getSessionUser: vi.fn() }));
vi.mock("@/lib/logger", () => {
	const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
	return { logger: { ...log, child: () => log } };
});
const tx = vi.hoisted(() => ({
	$queryRaw: vi.fn(),
	user: { findUniqueOrThrow: vi.fn(), delete: vi.fn(), update: vi.fn() },
	session: { deleteMany: vi.fn() },
}));
const db = vi.hoisted(() => ({
	$transaction: vi.fn(),
	user: { updateMany: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ prisma: db }));

import { revalidatePath } from "next/cache";
import { deleteUser, restoreUser } from "@/actions/userDeletion";
import { getSessionUser } from "@/lib/session";

const sessionUser = vi.mocked(getSessionUser);
const admin = { id: "admin1", role: "ADMIN" } as Awaited<
	ReturnType<typeof getSessionUser>
>;

/** The `_count` of a user, all zero unless overridden. */
function counts(overrides: Record<string, number> = {}) {
	return {
		_count: {
			memberships: 0,
			payments: 0,
			paymentsAdded: 0,
			coupons: 0,
			registrations: 0,
			eventsCreated: 0,
			newsCreated: 0,
			albumsCreated: 0,
			xcEnrollments: 0,
			xcSubmissions: 0,
			xcReviewedSubmissions: 0,
			xcProgresses: 0,
			...overrides,
		},
	};
}

beforeEach(() => {
	vi.clearAllMocks();
	sessionUser.mockResolvedValue(admin);
	db.$transaction.mockImplementation(async (fn) => fn(tx));
	tx.$queryRaw.mockResolvedValue([{ id: "u1" }]);
	tx.user.findUniqueOrThrow.mockResolvedValue(counts());
});

describe("deleteUser", () => {
	it("removes a user with no records for good", async () => {
		expect(await deleteUser("u1")).toEqual({ status: "deleted" });
		expect(tx.user.delete).toHaveBeenCalledWith({ where: { id: "u1" } });
		expect(tx.user.update).not.toHaveBeenCalled();
		expect(revalidatePath).toHaveBeenCalledWith("/admin/users");
	});

	it.each([
		"payments",
		"memberships",
		"coupons",
		"registrations",
		"xcSubmissions",
		"newsCreated",
		"albumsCreated",
	])("soft-deletes a user with %s, and ends their sessions", async (field) => {
		tx.user.findUniqueOrThrow.mockResolvedValue(counts({ [field]: 1 }));
		expect(await deleteUser("u1")).toEqual({ status: "deactivated" });
		expect(tx.user.delete).not.toHaveBeenCalled();
		expect(tx.user.update).toHaveBeenCalledWith({
			where: { id: "u1" },
			data: { deletedAt: expect.any(Date) },
		});
		expect(tx.session.deleteMany).toHaveBeenCalledWith({
			where: { userId: "u1" },
		});
	});

	it("refuses anyone but an admin", async () => {
		sessionUser.mockResolvedValue({ id: "u2", role: "USER" } as never);
		expect(await deleteUser("u1")).toEqual({
			error: true,
			message: "forbidden",
		});
		sessionUser.mockResolvedValue(null as never);
		expect(await deleteUser("u1")).toMatchObject({ message: "forbidden" });
		expect(db.$transaction).not.toHaveBeenCalled();
	});

	it("refuses to delete the admin's own account", async () => {
		expect(await deleteUser("admin1")).toEqual({
			error: true,
			message: "self",
		});
		expect(db.$transaction).not.toHaveBeenCalled();
	});

	it("reports a user that does not exist", async () => {
		tx.$queryRaw.mockResolvedValue([]);
		expect(await deleteUser("nope")).toEqual({
			error: true,
			message: "not_found",
		});
		expect(revalidatePath).not.toHaveBeenCalled();
	});

	it("reports a failure without throwing", async () => {
		db.$transaction.mockRejectedValue(new Error("boom"));
		expect(await deleteUser("u1")).toEqual({ error: true, message: "failed" });
	});
});

describe("restoreUser", () => {
	it("clears deletedAt on a soft-deleted user", async () => {
		db.user.updateMany.mockResolvedValue({ count: 1 });
		expect(await restoreUser("u1")).toEqual({ status: "restored" });
		expect(db.user.updateMany).toHaveBeenCalledWith({
			where: { id: "u1", deletedAt: { not: null } },
			data: { deletedAt: null },
		});
	});

	it("reports a user that is not deleted", async () => {
		db.user.updateMany.mockResolvedValue({ count: 0 });
		expect(await restoreUser("u1")).toEqual({
			error: true,
			message: "not_found",
		});
	});

	it("refuses anyone but an admin", async () => {
		sessionUser.mockResolvedValue({ id: "u2", role: "USER" } as never);
		expect(await restoreUser("u1")).toMatchObject({ message: "forbidden" });
		expect(db.user.updateMany).not.toHaveBeenCalled();
	});
});
