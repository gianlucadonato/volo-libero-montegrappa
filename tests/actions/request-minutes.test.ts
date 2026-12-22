import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/session", () => ({ getSessionUser: vi.fn() }));
vi.mock("@/lib/sendMail", () => ({ sendMail: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findFirst: vi.fn() } } }));

import {
	getMinutesRequestAccess,
	requestMinutes,
} from "@/actions/requestMinutes";
import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/sendMail";
import { getSessionUser } from "@/lib/session";

const mockSession = vi.mocked(getSessionUser);
const mockSendMail = vi.mocked(sendMail);
const mockFindUser = vi.mocked(prisma.user.findFirst);

const input = {
	meetingDate: "2024-06-16",
	notes: "Grazie\nAda",
	privacyPolicy: true,
};

function signIn(membershipYear: number) {
	mockSession.mockResolvedValue({ id: "u1", role: "USER" } as never);
	mockFindUser.mockResolvedValue({
		id: "u1",
		firstName: "Ada",
		lastName: "Rossi",
		email: "ada@example.com",
		memberships: [{ year: membershipYear, validUntil: null }],
	} as never);
}

beforeEach(() => {
	vi.clearAllMocks();
	mockSendMail.mockResolvedValue({ data: { id: "m1" }, error: null } as never);
});

describe("requestMinutes", () => {
	it("refuses logged-out visitors", async () => {
		mockSession.mockResolvedValue(undefined);
		expect(await getMinutesRequestAccess()).toEqual({ status: "unauthorized" });
		expect(await requestMinutes(input)).toEqual({ status: "unauthorized" });
		expect(mockSendMail).not.toHaveBeenCalled();
	});

	it("refuses users whose membership has expired", async () => {
		signIn(2020);
		expect(await getMinutesRequestAccess()).toEqual({ status: "not_member" });
		expect(await requestMinutes(input)).toEqual({ status: "not_member" });
		expect(mockSendMail).not.toHaveBeenCalled();
	});

	it("emails the secretary, with replies going to the member", async () => {
		signIn(2999);
		expect(await getMinutesRequestAccess()).toEqual({
			status: "ok",
			name: "Ada Rossi",
			email: "ada@example.com",
		});
		expect(await requestMinutes(input)).toEqual({ status: "success" });
		const mail = mockSendMail.mock.calls[0][0];
		expect(mail).toMatchObject({
			sendTo: "segreteria@vololiberomontegrappa.it",
			replyTo: "ada@example.com",
			subject: "Richiesta verbale assemblea del 16/06/2024 - Ada Rossi",
		});
		expect(mail.text).toContain("Grazie\nAda");
	});

	it.each([
		{ ...input, meetingDate: "" },
		{ ...input, meetingDate: "2999-01-01" },
		{ ...input, privacyPolicy: false },
	])("rejects invalid input %#", async (invalid) => {
		signIn(2999);
		expect(await requestMinutes(invalid)).toEqual({ status: "invalid" });
		expect(mockSendMail).not.toHaveBeenCalled();
	});

	it("tells the member when the email did not leave", async () => {
		signIn(2999);
		mockSendMail.mockResolvedValue({
			data: null,
			error: { message: "nope" },
		} as never);
		expect(await requestMinutes(input)).toEqual({ status: "error" });
	});
});
