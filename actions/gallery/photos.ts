"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { deleteGalleryFiles } from "@/lib/gallery-images";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { PhotoCaptionSchema } from "@/schemas";

const IdSchema = z.string().min(1);
const IdsSchema = z.array(IdSchema).min(1);

async function requireAdmin() {
	const user = await getSessionUser();
	if (user?.role !== "ADMIN") throw new Error("Unauthorized");
	return user;
}

/** Deletes photos for good, files included. */
export async function deletePhotos(albumId: string, photoIds: string[]) {
	const admin = await requireAdmin();
	const photos = await prisma.photo.findMany({
		where: {
			albumId: IdSchema.parse(albumId),
			id: { in: IdsSchema.parse(photoIds) },
		},
		select: { id: true, url: true, thumbUrl: true, videoUrl: true },
	});
	// Files first: if that fails the rows are still there to try again.
	await deleteGalleryFiles(photos);
	await prisma.photo.deleteMany({
		where: { id: { in: photos.map((photo) => photo.id) } },
	});
	logger.info(
		{ albumId, photos: photos.length, adminId: admin.id },
		"gallery: photos deleted",
	);
	revalidatePath("/foto", "layout");
}

/** Puts an album's photos in the order of `photoIds`. */
export async function reorderPhotos(albumId: string, photoIds: string[]) {
	await requireAdmin();
	const ids = IdsSchema.parse(photoIds);
	// One statement: an album can hold hundreds of photos.
	await prisma.$executeRaw`
		UPDATE "photo" AS p
		SET "position" = (o."place" - 1)::int
		FROM unnest(${ids}::text[]) WITH ORDINALITY AS o("id", "place")
		WHERE p."id" = o."id" AND p."album_id" = ${IdSchema.parse(albumId)}
	`;
	revalidatePath("/foto", "layout");
}

export async function updatePhotoCaption(photoId: string, caption: string) {
	await requireAdmin();
	await prisma.photo.update({
		where: { id: IdSchema.parse(photoId) },
		data: { caption: PhotoCaptionSchema.parse(caption) || null },
	});
	revalidatePath("/foto", "layout");
}

export async function setAlbumCover(albumId: string, photoId: string) {
	await requireAdmin();
	// Throws unless the photo is in this album.
	const photo = await prisma.photo.findFirstOrThrow({
		where: { id: IdSchema.parse(photoId), albumId: IdSchema.parse(albumId) },
		select: { id: true },
	});
	await prisma.album.update({
		where: { id: albumId },
		data: { coverPhotoId: photo.id },
	});
	revalidatePath("/foto", "layout");
}
