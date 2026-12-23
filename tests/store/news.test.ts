import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({
	prisma: { news: { findMany: vi.fn() } },
}));

import { prisma } from "@/lib/prisma";
import { listPublishedNews, uniqueNewsSlug } from "@/store/news";

const mockFindMany = prisma.news.findMany as unknown as ReturnType<
	typeof vi.fn
>;
const taken = (...slugs: string[]) =>
	mockFindMany.mockResolvedValue(slugs.map((slug) => ({ slug })));

beforeEach(() => vi.clearAllMocks());

describe("uniqueNewsSlug", () => {
	it("uses the base when it is free", async () => {
		taken("gara-2025");
		expect(await uniqueNewsSlug("gara")).toBe("gara");
	});

	it("appends the first free suffix", async () => {
		taken("gara", "gara-2", "gara-4");
		expect(await uniqueNewsSlug("gara")).toBe("gara-3");
	});

	it("never hands out a reserved route segment", async () => {
		taken();
		expect(await uniqueNewsSlug("new")).toBe("new-2");
	});

	it("counts deleted news as taken", async () => {
		taken();
		await uniqueNewsSlug("gara");
		expect(mockFindMany.mock.calls[0][0].where).not.toHaveProperty("deletedAt");
	});
});

describe("listPublishedNews", () => {
	const row = { id: "n1", contentHtml: "<h2>Gara</h2><p>Si &amp; vola</p>" };

	it("previews the summary, or how the text begins", async () => {
		mockFindMany.mockResolvedValue([
			{ ...row, excerpt: "Riassunto" },
			{ ...row, excerpt: null },
			{ ...row, excerpt: "" },
		]);
		const news = await listPublishedNews();
		expect(news.map(({ preview }) => preview)).toEqual([
			"Riassunto",
			"Gara Si & vola",
			"Gara Si & vola",
		]);
		expect(news[0]).not.toHaveProperty("contentHtml");
	});
});
