import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/auth", () => ({
	auth: { api: { getSession: vi.fn() } },
}));
vi.mock("next/headers", () => ({
	headers: vi.fn().mockResolvedValue(new Headers()),
}));
vi.mock("@/lib/address-search", () => ({
	searchPlaces: vi.fn(),
}));
vi.mock("@/lib/logger", () => ({
	logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() },
}));

import { GET } from "@/app/api/places/autocomplete/route";
import { auth } from "@/auth";
import { searchPlaces } from "@/lib/address-search";

const mockGetSession = auth.api.getSession as unknown as ReturnType<
	typeof vi.fn
>;
const mockSearch = searchPlaces as unknown as ReturnType<typeof vi.fn>;

const get = (query: string) =>
	new Request(`http://localhost/api/places/autocomplete${query}`);

beforeEach(() => {
	vi.clearAllMocks();
	mockGetSession.mockResolvedValue({ user: { id: "a1", role: "ADMIN" } });
});

describe("GET /api/places/autocomplete", () => {
	it("returns 401 without a session, without searching", async () => {
		mockGetSession.mockResolvedValue(null);
		expect((await GET(get("?q=garden"))).status).toBe(401);
		expect(mockSearch).not.toHaveBeenCalled();
	});

	it("returns 403 to non-admins, without searching", async () => {
		mockGetSession.mockResolvedValue({ user: { id: "u1", role: "MEMBER" } });
		expect((await GET(get("?q=garden"))).status).toBe(403);
		expect(mockSearch).not.toHaveBeenCalled();
	});

	it("rejects a query too short to be worth a request", async () => {
		expect((await GET(get("?q=ga"))).status).toBe(400);
		expect(mockSearch).not.toHaveBeenCalled();
	});

	it("returns the suggestions", async () => {
		const suggestions = [
			{
				id: "N1",
				label: "Garden Relais",
				description: "",
				city: "Romano d'Ezzelino",
				lat: 45,
				lon: 11,
			},
		];
		mockSearch.mockResolvedValue(suggestions);
		const res = await GET(get("?q=garden+relais"));
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ suggestions });
		expect(mockSearch).toHaveBeenCalledWith("garden relais");
	});
});
