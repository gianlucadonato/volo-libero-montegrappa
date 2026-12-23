import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({
	prisma: {
		album: { findMany: vi.fn(), findFirst: vi.fn() },
		photo: { groupBy: vi.fn() },
	},
}));

import { prisma } from "@/lib/prisma";
import {
	getAlbumBySlug,
	listAlbums,
	listTeaserPhotos,
	uniqueAlbumSlug,
} from "@/store/gallery";

const findMany = prisma.album.findMany as unknown as ReturnType<typeof vi.fn>;
const groupBy = prisma.photo.groupBy as unknown as ReturnType<typeof vi.fn>;
const findFirst = prisma.album.findFirst as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => {
	vi.clearAllMocks();
	findMany.mockResolvedValue([]);
	findFirst.mockResolvedValue(null);
	groupBy.mockResolvedValue([]);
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

it("counts an album's videos apart from its photos", async () => {
	findMany.mockResolvedValue([
		{ id: "a", cover: null, photos: [], _count: { photos: 5 } },
		{ id: "b", cover: null, photos: [], _count: { photos: 3 } },
	]);
	groupBy.mockResolvedValue([{ albumId: "a", _count: 2 }]);
	const albums = await listAlbums();
	expect(
		albums.map(({ photoCount, videoCount }) => [photoCount, videoCount]),
	).toEqual([
		[3, 2],
		[3, 0],
	]);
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

describe("listTeaserPhotos", () => {
	const photos = (prefix: string, count: number) =>
		Array.from({ length: count }, (_, i) => ({ id: `${prefix}${i}` }));

	it("reads published albums only", async () => {
		expect(await listTeaserPhotos()).toEqual([]);
		expect(findMany.mock.calls[0][0].where).toMatchObject({
			deletedAt: null,
			draft: false,
		});
	});

	it("takes turns between albums, covers first, up to 8", async () => {
		findMany.mockResolvedValue([
			{ slug: "a", cover: { id: "a2" }, photos: photos("a", 8) },
			{ slug: "b", cover: null, photos: photos("b", 1) },
			{ slug: "c", cover: null, photos: photos("c", 8) },
		]);
		const teaser = await listTeaserPhotos();
		expect(teaser.map(({ id }) => id)).toEqual([
			"a2",
			"b0",
			"c0",
			"a0",
			"c1",
			"a1",
			"c2",
			"a3",
		]);
		expect(teaser[0].album).toMatchObject({ slug: "a" });
	});
});
