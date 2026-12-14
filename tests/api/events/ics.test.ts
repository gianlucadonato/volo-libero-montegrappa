import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/env", () => ({
	env: { NEXT_PUBLIC_APP_URL: "https://club.example" },
}));
vi.mock("@/lib/logger", () => ({
	logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() },
}));
vi.mock("@/store/events", () => ({
	findCalendarEvent: vi.fn(),
	findCalendarEvents: vi.fn(),
}));
// Outside a request next-intl has no config: translate from the real messages.
vi.mock("next-intl/server", async () => {
	const { createTranslator } = await import("next-intl");
	return {
		getTranslations: async ({
			locale,
			namespace,
		}: {
			locale: "it" | "en";
			namespace: string;
		}) =>
			createTranslator({
				locale,
				namespace,
				messages: (await import(`@/messages/${locale}.json`)).default,
			}),
	};
});

import { GET as getEventIcs } from "@/app/api/events/[id]/ics/route";
import { GET as getFeed } from "@/app/api/events/calendar.ics/route";
import { findCalendarEvent, findCalendarEvents } from "@/store/events";

const mockFind = findCalendarEvent as unknown as ReturnType<typeof vi.fn>;
const mockFindAll = findCalendarEvents as unknown as ReturnType<typeof vi.fn>;

const event = (id: string, overrides = {}) => ({
	id,
	title: "Raduno di Primavera",
	description: "<p>Ritrovo</p>",
	eventDate: new Date("2026-06-12"),
	optionalDate: null,
	startTime: "09:00",
	endTime: null,
	location: "Borso",
	isMemberOnly: false,
	updatedAt: new Date("2026-05-01T10:00:00Z"),
	...overrides,
});

beforeEach(() => {
	vi.clearAllMocks();
});

describe("GET /api/events/{id}/ics", () => {
	const call = (id: string) =>
		getEventIcs(new Request(`http://localhost/api/events/${id}/ics`), {
			params: Promise.resolve({ id }),
		});

	it("returns the event as an attachment", async () => {
		mockFind.mockResolvedValue(event("evt1"));
		const response = await call("evt1");
		expect(response.status).toBe(200);
		expect(response.headers.get("content-type")).toBe(
			"text/calendar; charset=utf-8",
		);
		expect(response.headers.get("content-disposition")).toBe(
			'attachment; filename="raduno-di-primavera.ics"',
		);
		const body = await response.text();
		expect(body).toContain("UID:event-evt1@vololiberomontegrappa.it");
		expect(body).toContain("DTSTART:20260612T070000Z");
		expect(mockFind).toHaveBeenCalledWith("evt1");
	});

	it("returns 404 for an unknown event", async () => {
		mockFind.mockResolvedValue(null);
		expect((await call("missing")).status).toBe(404);
	});
});

describe("GET /api/events/calendar.ics", () => {
	const call = (headers: HeadersInit = {}) =>
		getFeed(
			new Request("http://localhost/api/events/calendar.ics", { headers }),
		);

	it("lists every event with the feed headers", async () => {
		mockFindAll.mockResolvedValue([
			event("evt1"),
			event("evt2", { isMemberOnly: true, title: "Cena" }),
		]);
		const response = await call();
		expect(response.status).toBe(200);
		expect(response.headers.get("content-type")).toBe(
			"text/calendar; charset=utf-8",
		);
		expect(response.headers.get("cache-control")).toBe("public, max-age=900");
		const body = await response.text();
		expect(body.match(/BEGIN:VEVENT/g)).toHaveLength(2);
		expect(body).toContain("X-WR-CALNAME:");
		expect(body).toContain("REFRESH-INTERVAL;VALUE=DURATION:PT6H");
		expect(body).toContain("SUMMARY:Cena (solo soci)");
	});

	it("answers 304 when the ETag still matches", async () => {
		mockFindAll.mockResolvedValue([event("evt1")]);
		const first = await call();
		const etag = first.headers.get("etag");
		expect(etag).toBeTruthy();

		const second = await call({ "If-None-Match": etag ?? "" });
		expect(second.status).toBe(304);
		expect(await second.text()).toBe("");

		mockFindAll.mockResolvedValue([]);
		const changed = await call({ "If-None-Match": etag ?? "" });
		expect(changed.status).toBe(200);
		expect(changed.headers.get("etag")).not.toBe(etag);
	});
});
