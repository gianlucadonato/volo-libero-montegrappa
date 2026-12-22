import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({
	prisma: { album: { findMany: vi.fn(), findFirst: vi.fn() } },
}));

import { prisma } from "@/lib/prisma";
import { getAlbumBySlug, listAlbums, uniqueAlbumSlug } from "@/store/gallery";

const findMany = prisma.album.findMany as unknown as ReturnType<typeof vi.fn>;
const findFirst = prisma.album.findFirst as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => {
	vi.clearAllMocks();
	findMany.mockResolvedValue([]);
	findFirst.mockResolvedValue(null);
});

describe("draft albums", () => {
	it("are left out unless asked for", async () => {
		await listAlbums();
		await getAlbumBySlug("gara");
		expect(findMany.mock.calls[0][0].where).toEqual({
			deletedAt: null,
			draft: false,
		});
		expect(findFirst.mock.calls[0][0].where).toEqual({
			deletedAt: null,
			draft: false,
			slug: "gara",
		});
	});

	it("are included for admins, but deleted albums never are", async () => {
		await listAlbums({ includeDrafts: true });
		await getAlbumBySlug("gara", { includeDrafts: true });
		expect(findMany.mock.calls[0][0].where).toEqual({ deletedAt: null });
		expect(findFirst.mock.calls[0][0].where).toEqual({
			deletedAt: null,
			slug: "gara",
		});
	});
});

describe("album cover", () => {
	const album = { id: "a", _count: { photos: 2 } };

	it("is the chosen photo, then the first one, then nothing", async () => {
		findMany.mockResolvedValue([
			{
				...album,
				cover: { thumbUrl: "chosen" },
				photos: [{ thumbUrl: "first" }],
			},
			{ ...album, cover: null, photos: [{ thumbUrl: "first" }] },
			{ ...album, cover: null, photos: [] },
		]);
		const albums = await listAlbums();
		expect(albums.map(({ coverUrl }) => coverUrl)).toEqual([
			"chosen",
			"first",
			null,
		]);
	});
});

describe("uniqueAlbumSlug", () => {
	it("skips taken and reserved slugs, deleted albums included", async () => {
		findMany.mockResolvedValue([{ slug: "gara" }, { slug: "gara-2" }]);
		expect(await uniqueAlbumSlug("gara")).toBe("gara-3");
		expect(findMany.mock.calls[0][0].where).not.toHaveProperty("deletedAt");
		findMany.mockResolvedValue([]);
		expect(await uniqueAlbumSlug("festa")).toBe("festa");
		expect(await uniqueAlbumSlug("new")).toBe("new-2");
	});
});
