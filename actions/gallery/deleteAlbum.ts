"use server";

import { revalidatePath } from "next/cache";
import { deleteGalleryFiles } from "@/lib/gallery-images";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";

/**
 * Deletes an album with its photos and their files. Only the album's row is
 * kept, soft-deleted, so its slug is never given to another album.
 */
export default async function deleteAlbum(id: string) {
	const user = await getSessionUser();
	if (user?.role !== "ADMIN") throw new Error("Unauthorized");

	const album = await prisma.album.findFirstOrThrow({
		where: { id, deletedAt: null },
		select: {
			photos: {
				select: { id: true, url: true, thumbUrl: true, videoUrl: true },
			},
		},
	});
	// Files first: if that fails the rows are still there, and the admin can
	// try again.
	await deleteGalleryFiles(album.photos);
	await prisma.$transaction([
		prisma.photo.deleteMany({
			where: { id: { in: album.photos.map((photo) => photo.id) } },
		}),
		prisma.album.update({ where: { id }, data: { deletedAt: new Date() } }),
	]);

	logger.info(
		{ albumId: id, photos: album.photos.length, adminId: user.id },
		"gallery: album deleted",
	);
	revalidatePath("/foto", "layout");
}
