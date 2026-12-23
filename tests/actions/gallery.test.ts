import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/logger", () => ({ logger: { info: vi.fn() } }));
vi.mock("@/lib/session", () => ({ getSessionUser: vi.fn() }));
vi.mock("@/lib/gallery-images", () => ({ deleteGalleryFiles: vi.fn() }));
vi.mock("@/store/gallery", () => ({
	uniqueAlbumSlug: vi.fn(async (base: string) => base),
}));
vi.mock("@/lib/prisma", () => ({
	prisma: {
		$transaction: vi.fn(),
		$executeRaw: vi.fn(),
		album: { create: vi.fn(), update: vi.fn(), findFirstOrThrow: vi.fn() },
		photo: {
			findMany: vi.fn(),
			deleteMany: vi.fn(),
			update: vi.fn(),
			findFirstOrThrow: vi.fn(),
		},
	},
}));

import deleteAlbum from "@/actions/gallery/deleteAlbum";
import {
	deletePhotos,
	reorderPhotos,
	setAlbumCover,
	updatePhotoCaption,
} from "@/actions/gallery/photos";
import upsertAlbum from "@/actions/gallery/upsertAlbum";
import { deleteGalleryFiles } from "@/lib/gallery-images";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";

type Mock = ReturnType<typeof vi.fn>;
const db = prisma as unknown as {
	$transaction: Mock;
	$executeRaw: Mock;
	album: Record<"create" | "update" | "findFirstOrThrow", Mock>;
	photo: Record<
		"findMany" | "deleteMany" | "update" | "findFirstOrThrow",
		Mock
	>;
};
const sessionUser = getSessionUser as unknown as Mock;
const removeFiles = deleteGalleryFiles as unknown as Mock;

const input = {
	title: "Città in volo",
	description: "",
	date: "",
	draft: true,
};
const photo = { id: "p1", url: "u", thumbUrl: "t", videoUrl: "v" };

beforeEach(() => {
	vi.resetAllMocks();
	sessionUser.mockResolvedValue({ id: "admin", role: "ADMIN" });
	db.album.create.mockResolvedValue({ id: "a1", slug: "x" });
	db.album.update.mockResolvedValue({ id: "a1", slug: "x" });
	db.album.findFirstOrThrow.mockResolvedValue({ photos: [photo] });
	db.photo.findMany.mockResolvedValue([photo]);
	db.photo.findFirstOrThrow.mockResolvedValue({ id: "p1" });
});

it.each([
	["upsertAlbum", () => upsertAlbum(input)],
	["deleteAlbum", () => deleteAlbum("a1")],
	["deletePhotos", () => deletePhotos("a1", ["p1"])],
	["reorderPhotos", () => reorderPhotos("a1", ["p1"])],
	["updatePhotoCaption", () => updatePhotoCaption("p1", "x")],
	["setAlbumCover", () => setAlbumCover("a1", "p1")],
])("%s refuses anyone but an admin", async (_name, action) => {
	for (const user of [null, { id: "u", role: "USER" }]) {
		sessionUser.mockResolvedValue(user);
		await expect(action()).rejects.toThrow("Unauthorized");
	}
	expect(removeFiles).not.toHaveBeenCalled();
	expect(db.$executeRaw).not.toHaveBeenCalled();
	expect(db.photo.update).not.toHaveBeenCalled();
	expect(db.album.update).not.toHaveBeenCalled();
	expect(db.album.create).not.toHaveBeenCalled();
});

describe("deleting", () => {
	it("removes the files before the rows", async () => {
		await deletePhotos("a1", ["p1"]);
		const query = db.photo.findMany.mock.calls[0][0];
		expect(query.where.albumId).toBe("a1");
		// A video left out here would stay public.
		expect(query.select.videoUrl).toBe(true);
		expect(removeFiles).toHaveBeenCalledWith([photo]);
		expect(removeFiles.mock.invocationCallOrder[0]).toBeLessThan(
			db.photo.deleteMany.mock.invocationCallOrder[0],
		);
	});

	it("keeps the rows when the files cannot be removed", async () => {
		removeFiles.mockRejectedValue(new Error("S3 down"));
		await expect(deletePhotos("a1", ["p1"])).rejects.toThrow("S3 down");
		await expect(deleteAlbum("a1")).rejects.toThrow("S3 down");
		expect(db.photo.deleteMany).not.toHaveBeenCalled();
		expect(db.$transaction).not.toHaveBeenCalled();
	});

	it("removes an album's photos and keeps only its row", async () => {
		await deleteAlbum("a1");
		expect(
			db.album.findFirstOrThrow.mock.calls[0][0].select.photos.select,
		).toMatchObject({ url: true, thumbUrl: true, videoUrl: true });
		expect(removeFiles).toHaveBeenCalledWith([photo]);
		expect(db.photo.deleteMany).toHaveBeenCalled();
		expect(db.album.update).toHaveBeenCalledWith({
			where: { id: "a1" },
			data: { deletedAt: expect.any(Date) },
		});
	});
});

describe("upsertAlbum", () => {
	it("clears empty fields and stores the day at UTC midnight", async () => {
		const { uniqueAlbumSlug } = await import("@/store/gallery");
		(uniqueAlbumSlug as unknown as Mock).mockResolvedValue("citta-in-volo");
		await upsertAlbum(input);
		expect(uniqueAlbumSlug).toHaveBeenCalledWith("citta-in-volo");
		expect(db.album.create.mock.calls[0][0].data).toMatchObject({
			slug: "citta-in-volo",
			description: null,
			date: null,
		});
		await upsertAlbum({ ...input, id: "a1", date: "2019-09-01" });
		const { data } = db.album.update.mock.calls[0][0];
		expect(data.date.toISOString()).toBe("2019-09-01T00:00:00.000Z");
		expect(data).not.toHaveProperty("slug");
	});
});
