import APIErrorResponse from "@/helpers/APIErrorResponse";
import { getHelicopters } from "@/lib/live-map-server";
import { LiveHelicoptersResponseSchema } from "@/schemas";

/**
 * /live-map/helicopters
 * @description Helicopters within 60 km of Monte Grappa, for the rescue layer (data from EasyXCScore, adsb.fi and adsb.lol)
 * @response LiveHelicoptersResponseSchema
 * @openapi
 */
export const GET = async () => {
	try {
		const helicopters = await getHelicopters();
		return Response.json(LiveHelicoptersResponseSchema.parse({ helicopters }), {
			headers: { "Cache-Control": "no-store" },
		});
	} catch (error) {
		return APIErrorResponse(error, { endpoint: "GET /live-map/helicopters" });
	}
};
