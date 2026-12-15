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
	payment: { findUnique: vi.fn(), create: vi.fn() },
	userMembership: { findUnique: vi.fn(), create: vi.fn() },
	coupon: { findFirst: vi.fn(), update: vi.fn(), aggregate: vi.fn() },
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

const card = {
	paymentMethod: "card" as const,
	amount: 4000,
	stripeCheckoutSessionId: "cs_1",
};
const manual = { paymentMethod: "cash" as const, amount: 4000 };
const paidAt = new Date("2026-12-20T10:00:00Z");
const payment = { id: "p1", userId: "u1", createdAt: paidAt };

/**
 * `user_membership` lookups: the club membership the user holds for the year
 * (`held`), and the payments that granted one (`grantedBy`).
 */
let held: { id: string } | null;
let grantedBy: string[];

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
	db.payment.findUnique.mockResolvedValue(null);
	db.payment.create.mockResolvedValue(payment);
	held = null;
	grantedBy = [payment.id];
	db.userMembership.findUnique.mockImplementation(
		({ where }: { where: { paymentId?: string } }) =>
			Promise.resolve(
				where.paymentId
					? grantedBy.includes(where.paymentId)
						? { id: "um1" }
						: null
					: held,
			),
	);
	db.userMembership.create.mockResolvedValue({ id: 7 });
	db.coupon.findFirst.mockResolvedValue(null);
	db.coupon.aggregate.mockResolvedValue({ _max: { validUntil: null } });
	db.user.findUniqueOrThrow.mockResolvedValue({ id: "u1" });
	couponsLeft(["FLY-1"]);
});

describe("grantMembership", () => {
	it("locks the user first, so grants for one user run one at a time", async () => {
		await grantMembership({ userId: "u1", year: 2027, payment: card });
		expect(db.userMembership.findUnique).toHaveBeenCalledWith({
			where: { userId_year_type: { userId: "u1", year: 2027, type: "CLUB" } },
		});
		const first = db.$queryRaw.mock.calls[0][0] as TemplateStringsArray;
		expect(sql(first)).toContain("FOR UPDATE");
		expect(db.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
			db.payment.create.mock.invocationCallOrder[0],
		);
	});

	it("grants, claims a coupon and emails once", async () => {
		const result = await grantMembership({
			userId: "u1",
			year: 2027,
			payment: card,
		});
		expect(result).toMatchObject({ status: "granted", couponCode: "FLY-1" });
		expect(db.payment.create).toHaveBeenCalledWith({
			data: expect.objectContaining({
				userId: "u1",
				year: 2027,
			}),
		});
		// A club membership, linked to its payment, valid from the payment until
		// 31 December of the year paid for.
		expect(db.userMembership.create).toHaveBeenCalledWith({
			data: expect.objectContaining({
				year: 2027,
				type: "CLUB",
				paymentId: "p1",
				validFrom: paidAt,
				validUntil: new Date("2027-12-31T00:00:00Z"),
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
			year: 2027,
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
		const result = await grantMembership({
			userId: "u1",
			year: 2027,
			payment: card,
		});
		expect(result).toMatchObject({
			status: "already_processed",
			duplicate: true,
		});
	});

	it("keeps a card payment from an existing member, for a refund", async () => {
		held = { id: "um1" };
		const result = await grantMembership({
			userId: "u1",
			year: 2027,
			payment: card,
		});
		expect(result.status).toBe("already_member");
		expect(db.payment.create).toHaveBeenCalledOnce();
		expect(db.userMembership.create).not.toHaveBeenCalled();
		expect(sendEmail).not.toHaveBeenCalled();
	});

	it("refuses a manual payment from an existing member without writing it", async () => {
		held = { id: "um1" };
		await expect(
			grantMembership({ userId: "u1", year: 2027, payment: manual }),
		).rejects.toBeInstanceOf(MembershipAlreadyHeldError);
		expect(db.payment.create).not.toHaveBeenCalled();
	});

	it("still grants when no coupon is left", async () => {
		couponsLeft([]);
		const result = await grantMembership({
			userId: "u1",
			year: 2027,
			payment: card,
		});
		expect(result).toMatchObject({
			status: "granted",
			couponCode: null,
			couponNotice: { kind: "pending" },
		});
		expect(sendEmail).toHaveBeenCalledWith(
			expect.objectContaining({
				couponCode: null,
				couponNotice: { kind: "pending" },
			}),
		);
	});

	it("only claims a coupon still valid on the day of joining", async () => {
		await grantMembership({ userId: "u1", year: 2027, payment: card });
		const claim = db.$queryRaw.mock.calls.find(([strings]) =>
			sql(strings).includes("UPDATE coupon"),
		);
		expect(sql(claim?.[0] as TemplateStringsArray)).toContain("valid_until");
		// The day of the payment, in Italy.
		expect(claim).toContain("2026-12-20");
	});

	it("tells a member who joined after the coupons expired why there is none", async () => {
		const lateAt = new Date("2027-03-02T09:00:00Z");
		const until = new Date("2027-03-01T00:00:36Z");
		db.payment.create.mockResolvedValue({ ...payment, createdAt: lateAt });
		db.coupon.aggregate.mockResolvedValue({ _max: { validUntil: until } });
		couponsLeft([]);
		const result = await grantMembership({
			userId: "u1",
			year: 2027,
			payment: card,
		});
		expect(result).toMatchObject({
			status: "granted",
			couponCode: null,
			couponNotice: { kind: "too_late", until },
		});
		expect(sendEmail).toHaveBeenCalledWith(
			expect.objectContaining({
				couponCode: null,
				couponNotice: { kind: "too_late", until },
			}),
		);
	});

	it("counts the last valid day of the coupons in full", async () => {
		// 21:00 in Italy on 1 March: still the coupons' last day.
		db.payment.create.mockResolvedValue({
			...payment,
			createdAt: new Date("2027-03-01T20:00:00Z"),
		});
		db.coupon.aggregate.mockResolvedValue({
			_max: { validUntil: new Date("2027-03-01T00:00:36Z") },
		});
		couponsLeft([]);
		const result = await grantMembership({
			userId: "u1",
			year: 2027,
			payment: card,
		});
		expect(result.couponNotice).toEqual({ kind: "pending" });
	});

	it("does not hand out an expired coupon the user already holds", async () => {
		db.payment.create.mockResolvedValue({
			...payment,
			createdAt: new Date("2027-04-01T09:00:00Z"),
		});
		db.coupon.findFirst.mockResolvedValue({
			id: "c1",
			code: "FLY-OLD",
			membershipId: null,
			validUntil: new Date("2027-03-01T00:00:36Z"),
		});
		couponsLeft([]);
		const result = await grantMembership({
			userId: "u1",
			year: 2027,
			payment: card,
		});
		expect(result.couponCode).toBeNull();
		expect(db.coupon.update).not.toHaveBeenCalled();
	});

	it("links the claimed coupon to the new membership", async () => {
		await grantMembership({ userId: "u1", year: 2027, payment: card });
		const claim = db.$queryRaw.mock.calls.find(([strings]) =>
			sql(strings).includes("UPDATE coupon"),
		);
		expect(sql(claim?.[0] as TemplateStringsArray)).toContain("membership_id");
		// Values follow the template strings: user, membership, then the year.
		expect(claim?.slice(1, 3)).toEqual(["u1", 7]);
	});

	it("reuses the coupon a user already holds for that year, linking it", async () => {
		db.coupon.findFirst.mockResolvedValue({
			id: "c1",
			code: "FLY-OLD",
			membershipId: null,
		});
		const result = await grantMembership({
			userId: "u1",
			year: 2027,
			payment: card,
		});
		expect(result.couponCode).toBe("FLY-OLD");
		expect(db.coupon.update).toHaveBeenCalledWith({
			where: { id: "c1" },
			data: { membershipId: 7 },
		});
		const claims = db.$queryRaw.mock.calls.filter(([strings]) =>
			sql(strings).includes("UPDATE coupon"),
		);
		expect(claims).toHaveLength(0);
	});

	it("does not fail the grant when the email fails", async () => {
		sendEmail.mockRejectedValueOnce(new Error("smtp down"));
		const result = await grantMembership({
			userId: "u1",
			year: 2027,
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
			year: 2027,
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
			grantMembership({ userId: "u1", year: 2027, payment: card }),
		).rejects.toBe(error);
	});
});
