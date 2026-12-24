import APIErrorResponse from "@/helpers/APIErrorResponse";
import { getSilentAircraft } from "@/lib/live-map-server";
import { LivePositionsResponseSchema } from "@/schemas";

/**
 * /live-map/silent
 * @description Aircraft seen over the flying area in the last 8 hours that stopped transmitting more than 4 minutes ago, for the out-of-signal list (data from EasyXCScore)
 * @response LivePositionsResponseSchema
 * @openapi
 */
export const GET = async () => {
	try {
		const aircraft = await getSilentAircraft();
		return Response.json(LivePositionsResponseSchema.parse({ aircraft }), {
			headers: { "Cache-Control": "no-store" },
		});
	} catch (error) {
		return APIErrorResponse(error, { endpoint: "GET /live-map/silent" });
	}
};
