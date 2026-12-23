import Boom from "@hapi/boom";
import { headers } from "next/headers";
import { auth } from "@/auth";
import { GALLERY_VIDEO_MAX_UPLOAD_MB } from "@/config/constants";
import APIErrorResponse from "@/helpers/APIErrorResponse";
import { createGalleryVideoUpload } from "@/lib/gallery-images";
import { prisma } from "@/lib/prisma";
import { GalleryVideoUploadBodySchema } from "@/schemas/api";

/**
 * /gallery/albums/[id]/videos
 * @description Get a link to upload a video straight to S3. Once it is there, POST its still image and its id to /gallery/albums/[id]/photos. Admins only
 * @pathParams IdParamsSchema
 * @body GalleryVideoUploadBodySchema
 * @response GalleryVideoUploadSchema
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

		const body = GalleryVideoUploadBodySchema.safeParse(
			await request.json().catch(() => null),
		);
		if (!body.success) return APIErrorResponse(Boom.badRequest("Invalid size"));
		if (body.data.size > GALLERY_VIDEO_MAX_UPLOAD_MB * 1024 * 1024) {
			return APIErrorResponse(
				Boom.entityTooLarge(
					`Video must be under ${GALLERY_VIDEO_MAX_UPLOAD_MB} MB`,
				),
			);
		}

		return Response.json(await createGalleryVideoUpload(body.data.size));
	} catch (error) {
		return APIErrorResponse(error, {
			endpoint: "POST /api/gallery/albums/[id]/videos",
			message: "Failed to prepare the video upload",
		});
	}
}
