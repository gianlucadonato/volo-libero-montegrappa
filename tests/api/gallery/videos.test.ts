import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/auth", () => ({ auth: { api: { getSession: vi.fn() } } }));
vi.mock("next/headers", () => ({
	headers: vi.fn().mockResolvedValue(new Headers()),
}));
vi.mock("@/lib/gallery-images", () => ({ createGalleryVideoUpload: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
	prisma: { album: { findFirst: vi.fn() } },
}));
vi.mock("@/lib/logger", () => ({
	logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() },
}));

import { POST } from "@/app/api/gallery/albums/[id]/videos/route";
import { auth } from "@/auth";
import { createGalleryVideoUpload } from "@/lib/gallery-images";
import { prisma } from "@/lib/prisma";

const fn = (value: unknown) => value as ReturnType<typeof vi.fn>;
const session = fn(auth.api.getSession);
const createUpload = fn(createGalleryVideoUpload);
const findAlbum = fn(prisma.album.findFirst);

const post = (body: unknown) =>
	POST(
		new Request("http://localhost", {
			method: "POST",
			body: JSON.stringify(body),
		}),
		{ params: Promise.resolve({ id: "a1" }) },
	);

beforeEach(() => {
	vi.clearAllMocks();
	session.mockResolvedValue({ user: { id: "u1", role: "ADMIN" } });
	findAlbum.mockResolvedValue({ id: "a1" });
	createUpload.mockResolvedValue({ videoId: "v1" });
});

describe("POST /api/gallery/albums/[id]/videos", () => {
	it("gives upload links to admins only", async () => {
		session.mockResolvedValue(null);
		expect((await post({ size: 10 })).status).toBe(401);
		session.mockResolvedValue({ user: { id: "u1", role: "MEMBER" } });
		expect((await post({ size: 10 })).status).toBe(403);
		expect(createUpload).not.toHaveBeenCalled();
	});

	it("checks the album and the size", async () => {
		for (const body of [null, {}, { size: 0 }, { size: 1.5 }]) {
			expect((await post(body)).status).toBe(400);
		}
		expect((await post({ size: 700 * 1024 * 1024 + 1 })).status).toBe(413);
		findAlbum.mockResolvedValue(null);
		expect((await post({ size: 10 })).status).toBe(404);
		expect(createUpload).not.toHaveBeenCalled();
	});

	it("returns a link for exactly that size", async () => {
		const response = await post({ size: 10 });
		expect(await response.json()).toEqual({ videoId: "v1" });
		expect(createUpload).toHaveBeenCalledWith(10);
	});
});
