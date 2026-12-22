import Boom from "@hapi/boom";
import { headers } from "next/headers";
import { auth } from "@/auth";
import APIErrorResponse from "@/helpers/APIErrorResponse";
import { searchPlaces } from "@/lib/address-search";
import { PlaceAutocompleteQuerySchema } from "@/schemas";

/**
 * /places/autocomplete
 * @description Suggest places for an event's location as an admin types (venues, landing fields, towns, addresses), each with its coordinates
 * @queryParams PlaceAutocompleteQuerySchema
 * @response PlaceAutocompleteResponseSchema
 * @auth bearer
 * @openapi
 */
export async function GET(request: Request) {
	try {
		// Admins only: it serves the event form, and the public geocoder is
		// free under a fair-use policy.
		const session = await auth.api.getSession({ headers: await headers() });
		if (!session) {
			return APIErrorResponse(Boom.unauthorized());
		}
		if (session.user.role !== "ADMIN") {
			return APIErrorResponse(Boom.forbidden());
		}

		const { searchParams } = new URL(request.url);
		const parsed = PlaceAutocompleteQuerySchema.safeParse({
			q: searchParams.get("q"),
		});
		if (!parsed.success) {
			return APIErrorResponse(Boom.badRequest("Invalid query parameters"));
		}

		const suggestions = await searchPlaces(parsed.data.q);
		return Response.json({ suggestions });
	} catch (error) {
		return APIErrorResponse(error, {
			endpoint: "GET /api/places/autocomplete",
			message: "Failed to autocomplete the place",
		});
	}
}
