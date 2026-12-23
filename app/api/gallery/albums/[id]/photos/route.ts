import Boom from "@hapi/boom";
import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/auth";
import {
	GALLERY_PHOTO_ACCEPTED_TYPES,
	GALLERY_PHOTO_MAX_UPLOAD_MB,
} from "@/config/constants";
import APIErrorResponse from "@/helpers/APIErrorResponse";
import {
	deleteGalleryFiles,
	galleryVideoUrl,
	isGalleryVideoUploaded,
	uploadGalleryPhoto,
} from "@/lib/gallery-images";
import { prisma } from "@/lib/prisma";
import { photoSelect } from "@/store/gallery";

const PositionSchema = z.coerce.number().int().min(0).max(1_000_000);
const VideoSchema = z.object({
	videoId: z.uuid(),
	videoDuration: z.coerce.number().int().min(0).max(86_400),
});

/**
 * /gallery/albums/[id]/photos
 * @description Add a photo to a gallery album, or a video uploaded through /gallery/albums/[id]/videos. Admins only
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

		let video: { videoUrl: string; videoDuration: number } | undefined;
		if (formData.has("videoId")) {
			const fields = VideoSchema.safeParse({
				videoId: formData.get("videoId"),
				videoDuration: formData.get("videoDuration"),
			});
			if (!fields.success) {
				return APIErrorResponse(Boom.badRequest("Invalid video"));
			}
			const { videoId, videoDuration } = fields.data;
			if (!(await isGalleryVideoUploaded(videoId))) {
				return APIErrorResponse(Boom.badRequest("The video is not uploaded"));
			}
			video = { videoUrl: galleryVideoUrl(videoId), videoDuration };
			// Its file belongs to that row: a failure below must not delete it.
			const used = await prisma.photo.findUnique({
				where: { videoUrl: video.videoUrl },
				select: { id: true },
			});
			if (used) return APIErrorResponse(Boom.conflict("Video already added"));
		}

		// No row points at the files: don't leave them public and forgotten.
		const videoUrl = video?.videoUrl ?? null;
		const uploaded = await uploadGalleryPhoto(
			new Uint8Array(await file.arrayBuffer()),
		).catch(async (error) => {
			if (videoUrl) {
				await deleteGalleryFiles([{ url: "", thumbUrl: "", videoUrl }]).catch(
					() => {},
				);
			}
			throw error;
		});
		try {
			const photo = await prisma.photo.create({
				data: {
					...uploaded,
					...video,
					albumId: album.id,
					position: position.data,
				},
				select: photoSelect,
			});
			return Response.json(photo);
		} catch (error) {
			await deleteGalleryFiles([{ ...uploaded, videoUrl }]).catch(() => {});
			throw error;
		}
	} catch (error) {
		return APIErrorResponse(error, {
			endpoint: "POST /api/gallery/albums/[id]/photos",
			message: "Failed to upload the photo",
		});
	}
}
