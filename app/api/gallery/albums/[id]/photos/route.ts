import Boom from "@hapi/boom";
import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/auth";
import {
	GALLERY_PHOTO_ACCEPTED_TYPES,
	GALLERY_PHOTO_MAX_UPLOAD_MB,
} from "@/config/constants";
import APIErrorResponse from "@/helpers/APIErrorResponse";
import { deleteGalleryFiles, uploadGalleryPhoto } from "@/lib/gallery-images";
import { prisma } from "@/lib/prisma";
import { photoSelect } from "@/store/gallery";

const PositionSchema = z.coerce.number().int().min(0).max(1_000_000);

/**
 * /gallery/albums/[id]/photos
 * @description Upload a photo to a gallery album. Admins only
 * @pathParams IdParamsSchema
 * @body GalleryPhotoUploadBodySchema
 * @contentType multipart/form-data
 * @response GalleryPhotoSchema
 * @auth bearer
 * @openapi
 */
export async function POST(
	request: Request,
	context: { params: Promise<{ id: string }> },
) {
	try {
		const session = await auth.api.getSession({ headers: await headers() });
		if (!session) return APIErrorResponse(Boom.unauthorized());
		if (session.user.role !== "ADMIN") {
			return APIErrorResponse(Boom.forbidden());
		}

		const { id } = await context.params;
		const album = await prisma.album.findFirst({
			where: { id, deletedAt: null },
			select: { id: true },
		});
		if (!album) return APIErrorResponse(Boom.notFound("Album not found"));

		const formData = await request.formData();
		const file = formData.get("file");
		if (!(file instanceof File)) {
			return APIErrorResponse(Boom.badRequest("No file provided"));
		}
		if (!GALLERY_PHOTO_ACCEPTED_TYPES.includes(file.type)) {
			return APIErrorResponse(
				Boom.unsupportedMediaType("Only JPEG, PNG or WebP images are allowed"),
			);
		}
		if (file.size > GALLERY_PHOTO_MAX_UPLOAD_MB * 1024 * 1024) {
			return APIErrorResponse(
				Boom.entityTooLarge(
					`Photo must be under ${GALLERY_PHOTO_MAX_UPLOAD_MB} MB`,
				),
			);
		}
		const position = PositionSchema.safeParse(formData.get("position") ?? 0);
		if (!position.success) {
			return APIErrorResponse(Boom.badRequest("Invalid position"));
		}

		const uploaded = await uploadGalleryPhoto(
			new Uint8Array(await file.arrayBuffer()),
		);
		try {
			const photo = await prisma.photo.create({
				data: { ...uploaded, albumId: album.id, position: position.data },
				select: photoSelect,
			});
			return Response.json(photo);
		} catch (error) {
			// No row points at the files: don't leave them public and forgotten.
			await deleteGalleryFiles([uploaded]).catch(() => {});
			throw error;
		}
	} catch (error) {
		return APIErrorResponse(error, {
			endpoint: "POST /api/gallery/albums/[id]/photos",
			message: "Failed to upload the photo",
		});
	}
}
