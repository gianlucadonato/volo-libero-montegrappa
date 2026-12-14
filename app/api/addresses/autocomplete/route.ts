import Boom from "@hapi/boom";
import { headers } from "next/headers";
import { auth } from "@/auth";
import APIErrorResponse from "@/helpers/APIErrorResponse";
import { searchAddresses } from "@/lib/address-search";
import { AddressAutocompleteQuerySchema } from "@/schemas";

/**
 * /addresses/autocomplete
 * @description Suggest home addresses for the profile form as the user types, each with its street, city, zip code, province and country
 * @queryParams AddressAutocompleteQuerySchema
 * @response AddressAutocompleteResponseSchema
 * @auth bearer
 * @openapi
 */
export async function GET(request: Request) {
	try {
		// Logged in only: the public geocoder is free under a fair-use policy.
		const session = await auth.api.getSession({ headers: await headers() });
		if (!session) {
			return APIErrorResponse(Boom.unauthorized());
		}

		const { searchParams } = new URL(request.url);
		const parsed = AddressAutocompleteQuerySchema.safeParse({
			q: searchParams.get("q"),
		});
		if (!parsed.success) {
			return APIErrorResponse(Boom.badRequest("Invalid query parameters"));
		}

		const suggestions = await searchAddresses(parsed.data.q);
		return Response.json({ suggestions });
	} catch (error) {
		return APIErrorResponse(error, {
			endpoint: "GET /api/addresses/autocomplete",
			message: "Failed to autocomplete the address",
		});
	}
}
