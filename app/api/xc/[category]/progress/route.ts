import Boom from "@hapi/boom";
import { headers } from "next/headers";
import z from "zod";
import { getXcProgressByCategory } from "@/actions/xc/getXcProgress";
import { auth } from "@/auth";
import APIErrorResponse from "@/helpers/APIErrorResponse";
import { XcCategoryLevel } from "@/prisma/generated/enums";
import { XcProgressSchema } from "@/schemas";

const ParamsSchema = z.object({
	category: z.nativeEnum(XcCategoryLevel),
});

/**
 * /xc/[category]/progress
 * @description Fetch XC progress for a specific category
 * @pathParams ParamsSchema
 * @response XcProgressSchema
 * @auth bearer
 * @openapi
 */

export const GET = async (
	_request: Request,
	context: { params: Promise<{ category: string }> },
) => {
	const session = await auth.api.getSession({
		headers: await headers(),
	});
	if (!session) {
		return APIErrorResponse(Boom.unauthorized());
	}

	const { category } = await context.params;
	const { success, data: parsedParams } = ParamsSchema.safeParse({
		category: category?.toUpperCase(),
	});
	if (!success) {
		return APIErrorResponse(Boom.badRequest("Category not valid"));
	}
	try {
		const progress = await getXcProgressByCategory(
			session.user.id,
			parsedParams.category,
		);
		if (!progress) {
			return new Response(null, { status: 204 });
		}
		const parsedProgress = XcProgressSchema.parse(progress);
		return Response.json(parsedProgress);
	} catch (error) {
		return APIErrorResponse(error, {
			endpoint: "GET /xc/[category]/progress",
			category,
		});
	}
};
