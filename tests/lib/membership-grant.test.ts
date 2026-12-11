import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/logger", () => {
	const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
	return { logger: { ...log, child: () => log } };
});
vi.mock("@/emails/sendPaymentConfirmationEmail", () => ({
	sendPaymentConfirmationEmail: vi.fn(),
}));

const db = vi.hoisted(() => ({
	$transaction: vi.fn(),
	$queryRaw: vi.fn(),
	membership: { findUniqueOrThrow: vi.fn() },
	payment: { findUnique: vi.fn(), findFirst: vi.fn(), create: vi.fn() },
	userMembership: { findUnique: vi.fn(), create: vi.fn() },
	coupon: { findFirst: vi.fn() },
	user: { findUniqueOrThrow: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ prisma: db }));

import { sendPaymentConfirmationEmail } from "@/emails/sendPaymentConfirmationEmail";
import {
	grantMembership,
	MembershipAlreadyHeldError,
} from "@/lib/membership-grant";
import { Prisma } from "@/prisma/generated/client";

const sendEmail = vi.mocked(sendPaymentConfirmationEmail);

const membership = {
	id: "m27",
	year: 2027,
	name: "Club 2027",
	validFrom: new Date("2026-12-15T00:00:00Z"),
	validUntil: new Date("2027-12-31T00:00:00Z"),
};
const card = {
	paymentMethod: "card",
	amount: 4000,
	slug: "VLM27",
	stripeCheckoutSessionId: "cs_1",
};
const manual = { paymentMethod: "cash", amount: 4000, slug: "VLM-2027" };
const payment = { id: "p1", userId: "u1" };

/** The SQL text of a tagged `$queryRaw` call. */
const sql = (strings: TemplateStringsArray) => strings.join("?");

function couponsLeft(codes: string[]) {
	db.$queryRaw.mockImplementation((strings: TemplateStringsArray) =>
		Promise.resolve(
			sql(strings).includes("UPDATE coupon")
				? codes.splice(0, 1).map((code) => ({ code }))
				: [{ id: "u1" }],
		),
	);
}

beforeEach(() => {
	vi.clearAllMocks();
	db.$transaction.mockImplementation((fn: (tx: typeof db) => unknown) =>
		fn(db),
	);
	db.membership.findUniqueOrThrow.mockResolvedValue(membership);
	db.payment.findUnique.mockResolvedValue(null);
	db.payment.create.mockResolvedValue(payment);
	db.payment.findFirst.mockResolvedValue({ id: payment.id });
	db.userMembership.findUnique.mockResolvedValue(null);
	db.coupon.findFirst.mockResolvedValue(null);
	db.user.findUniqueOrThrow.mockResolvedValue({ id: "u1" });
	couponsLeft(["FLY-1"]);
});

describe("grantMembership", () => {
	it("locks the user first, so grants for one user run one at a time", async () => {
		await grantMembership({ userId: "u1", membershipId: "m27", payment: card });
		const first = db.$queryRaw.mock.calls[0][0] as TemplateStringsArray;
		expect(sql(first)).toContain("FOR UPDATE");
		expect(db.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
			db.payment.create.mock.invocationCallOrder[0],
		);
	});

	it("grants, claims a coupon and emails once", async () => {
		const result = await grantMembership({
			userId: "u1",
			membershipId: "m27",
			payment: card,
		});
		expect(result).toMatchObject({ status: "granted", couponCode: "FLY-1" });
		expect(db.payment.create).toHaveBeenCalledWith({
			data: expect.objectContaining({ product: "m27", userId: "u1" }),
		});
		expect(db.userMembership.create).toHaveBeenCalledWith({
			data: expect.objectContaining({
				year: 2027,
				validFrom: membership.validFrom,
				validUntil: membership.validUntil,
			}),
		});
		expect(sendEmail).toHaveBeenCalledOnce();
		expect(sendEmail).toHaveBeenCalledWith(
			expect.objectContaining({ year: 2027, couponCode: "FLY-1" }),
		);
	});

	it("does nothing again for a session already recorded", async () => {
		db.payment.findUnique.mockResolvedValue(payment);
		const result = await grantMembership({
			userId: "u1",
			membershipId: "m27",
			payment: card,
		});
		expect(result).toMatchObject({
			status: "already_processed",
			duplicate: false,
		});
		expect(db.payment.create).not.toHaveBeenCalled();
		expect(db.userMembership.create).not.toHaveBeenCalled();
		expect(sendEmail).not.toHaveBeenCalled();
	});

	it("still flags a duplicate payment as such when its session comes back", async () => {
		// The webhook recorded it as already_member; the success page, or a
		// reload of it, must still say a refund is coming.
		db.payment.findUnique.mockResolvedValue({ id: "p2", userId: "u1" });
		db.payment.findFirst.mockResolvedValue({ id: "p1" });
		const result = await grantMembership({
			userId: "u1",
			membershipId: "m27",
			payment: card,
		});
		expect(result).toMatchObject({
			status: "already_processed",
			duplicate: true,
		});
	});

	it("keeps a card payment from an existing member, for a refund", async () => {
		db.userMembership.findUnique.mockResolvedValue({ id: "um1" });
		const result = await grantMembership({
			userId: "u1",
			membershipId: "m27",
			payment: card,
		});
		expect(result.status).toBe("already_member");
		expect(db.payment.create).toHaveBeenCalledOnce();
		expect(db.userMembership.create).not.toHaveBeenCalled();
		expect(sendEmail).not.toHaveBeenCalled();
	});

	it("refuses a manual payment from an existing member without writing it", async () => {
		db.userMembership.findUnique.mockResolvedValue({ id: "um1" });
		await expect(
			grantMembership({ userId: "u1", membershipId: "m27", payment: manual }),
		).rejects.toBeInstanceOf(MembershipAlreadyHeldError);
		expect(db.payment.create).not.toHaveBeenCalled();
	});

	it("still grants when no coupon is left", async () => {
		couponsLeft([]);
		const result = await grantMembership({
			userId: "u1",
			membershipId: "m27",
			payment: card,
		});
		expect(result).toMatchObject({ status: "granted", couponCode: null });
		expect(sendEmail).toHaveBeenCalledWith(
			expect.objectContaining({ couponCode: null }),
		);
	});

	it("reuses the coupon a user already holds for that year", async () => {
		db.coupon.findFirst.mockResolvedValue({ code: "FLY-OLD" });
		const result = await grantMembership({
			userId: "u1",
			membershipId: "m27",
			payment: card,
		});
		expect(result.couponCode).toBe("FLY-OLD");
		const claims = db.$queryRaw.mock.calls.filter(([strings]) =>
			sql(strings).includes("UPDATE coupon"),
		);
		expect(claims).toHaveLength(0);
	});

	it("does not fail the grant when the email fails", async () => {
		sendEmail.mockRejectedValueOnce(new Error("smtp down"));
		const result = await grantMembership({
			userId: "u1",
			membershipId: "m27",
			payment: card,
		});
		expect(result.status).toBe("granted");
	});

	it("treats losing the insert race for the same session as already processed", async () => {
		db.$transaction.mockRejectedValueOnce(
			new Prisma.PrismaClientKnownRequestError("unique", {
				code: "P2002",
				clientVersion: "test",
			}),
		);
		db.payment.findUnique.mockResolvedValue(payment);
		const result = await grantMembership({
			userId: "u1",
			membershipId: "m27",
			payment: card,
		});
		expect(result.status).toBe("already_processed");
		expect(sendEmail).not.toHaveBeenCalled();
	});

	it("rethrows a unique violation that recorded nothing, for a retry", async () => {
		const error = new Prisma.PrismaClientKnownRequestError("unique", {
			code: "P2002",
			clientVersion: "test",
		});
		db.$transaction.mockRejectedValueOnce(error);
		await expect(
			grantMembership({ userId: "u1", membershipId: "m27", payment: card }),
		).rejects.toBe(error);
	});
});
