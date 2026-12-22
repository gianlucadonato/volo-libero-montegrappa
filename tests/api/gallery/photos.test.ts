import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/auth", () => ({ auth: { api: { getSession: vi.fn() } } }));
vi.mock("next/headers", () => ({
	headers: vi.fn().mockResolvedValue(new Headers()),
}));
vi.mock("@/lib/gallery-images", () => ({
	uploadGalleryPhoto: vi.fn(),
	deleteGalleryFiles: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({
	prisma: { album: { findFirst: vi.fn() }, photo: { create: vi.fn() } },
}));
vi.mock("@/lib/logger", () => ({
	logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() },
}));

import { POST } from "@/app/api/gallery/albums/[id]/photos/route";
import { auth } from "@/auth";
import { deleteGalleryFiles, uploadGalleryPhoto } from "@/lib/gallery-images";
import { prisma } from "@/lib/prisma";

const fn = (value: unknown) => value as ReturnType<typeof vi.fn>;
const session = fn(auth.api.getSession);
const upload = fn(uploadGalleryPhoto);
const removeFiles = fn(deleteGalleryFiles);
const findAlbum = fn(prisma.album.findFirst);
const createPhoto = fn(prisma.photo.create);

const files = { url: "u", thumbUrl: "t", width: 2, height: 1 };
const jpeg = (size = 10) =>
	new File([new Uint8Array(size)], "a.jpg", { type: "image/jpeg" });

function post(file?: File, position?: string) {
	const body = new FormData();
	if (file) body.append("file", file);
	if (position !== undefined) body.append("position", position);
	return POST(new Request("http://localhost", { method: "POST", body }), {
		params: Promise.resolve({ id: "a1" }),
	});
}

beforeEach(() => {
	vi.clearAllMocks();
	session.mockResolvedValue({ user: { id: "u1", role: "ADMIN" } });
	findAlbum.mockResolvedValue({ id: "a1" });
	upload.mockResolvedValue(files);
	removeFiles.mockResolvedValue(undefined);
	createPhoto.mockResolvedValue({ id: "p1" });
});

describe("POST /api/gallery/albums/[id]/photos", () => {
	it("refuses visitors and non-admins", async () => {
		session.mockResolvedValue(null);
		expect((await post(jpeg())).status).toBe(401);
		session.mockResolvedValue({ user: { id: "u1", role: "USER" } });
		expect((await post(jpeg())).status).toBe(403);
		expect(upload).not.toHaveBeenCalled();
	});

	it("returns 404 for a missing or deleted album", async () => {
		findAlbum.mockResolvedValue(null);
		expect((await post(jpeg())).status).toBe(404);
		expect(findAlbum.mock.calls[0][0].where).toEqual({
			id: "a1",
			deletedAt: null,
		});
	});

	it("validates the file and the position", async () => {
		expect((await post()).status).toBe(400);
		expect((await post(jpeg(), "-1")).status).toBe(400);
		const svg = new File(["<svg/>"], "a.svg", { type: "image/svg+xml" });
		expect((await post(svg)).status).toBe(415);
		expect((await post(jpeg(20 * 1024 * 1024 + 1))).status).toBe(413);
		expect(upload).not.toHaveBeenCalled();
	});

	it("stores the photo in the album at its position", async () => {
		const response = await post(jpeg(), "7");
		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ id: "p1" });
		expect(createPhoto.mock.calls[0][0].data).toEqual({
			...files,
			albumId: "a1",
			position: 7,
		});
	});

	it("removes the uploaded files when the row cannot be saved", async () => {
		createPhoto.mockRejectedValue(new Error("db down"));
		expect((await post(jpeg())).status).toBe(500);
		expect(removeFiles).toHaveBeenCalledWith([files]);
	});
});
