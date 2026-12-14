import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/auth", () => ({
	auth: { api: { getSession: vi.fn() } },
}));
vi.mock("next/headers", () => ({
	headers: vi.fn().mockResolvedValue(new Headers()),
}));
vi.mock("@/lib/address-search", () => ({
	searchAddresses: vi.fn(),
}));
vi.mock("@/lib/logger", () => ({
	logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() },
}));

import { GET } from "@/app/api/addresses/autocomplete/route";
import { auth } from "@/auth";
import { searchAddresses } from "@/lib/address-search";

const mockGetSession = auth.api.getSession as unknown as ReturnType<
	typeof vi.fn
>;
const mockSearch = searchAddresses as unknown as ReturnType<typeof vi.fn>;

const get = (query: string) =>
	new Request(`http://localhost/api/addresses/autocomplete${query}`);

beforeEach(() => {
	vi.clearAllMocks();
	mockGetSession.mockResolvedValue({ user: { id: "u1", role: "USER" } });
});

describe("GET /api/addresses/autocomplete", () => {
	it("returns 401 without a session, without searching", async () => {
		mockGetSession.mockResolvedValue(null);
		expect((await GET(get("?q=via+roma"))).status).toBe(401);
		expect(mockSearch).not.toHaveBeenCalled();
	});

	it("rejects a query too short to be worth a request", async () => {
		expect((await GET(get("?q=vi"))).status).toBe(400);
		expect(mockSearch).not.toHaveBeenCalled();
	});

	it("returns the suggestions", async () => {
		const suggestions = [{ id: "N1", label: "Via Roma, 1" }];
		mockSearch.mockResolvedValue(suggestions);
		const res = await GET(get("?q=via+roma"));
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ suggestions });
		expect(mockSearch).toHaveBeenCalledWith("via roma");
	});
});
