import { randomUUID } from "node:crypto";
import Boom from "@hapi/boom";
import { ZodError } from "zod";
import { logger } from "@/lib/logger";

export default function APIErrorResponse(
	error: unknown,
	meta?: Record<string, unknown>,
) {
	if (Boom.isBoom(error)) {
		const status = error.output.statusCode;
		// A deliberate rejection. 5xx is our fault; 4xx is the caller's and goes
		// out at info, so support can see why a request was refused (a duplicate
		// IGC track, an unverified email...). 401 is skipped: every logged-out
		// visitor of a protected endpoint produces one.
		if (status >= 500) {
			logger.error({ err: error, status, ...meta }, error.message);
		} else if (status !== 401) {
			logger.info({ status, ...meta }, `request rejected: ${error.message}`);
		}
		return Response.json(
			{ error: error.message },
			{
				status: error.output.statusCode,
				statusText: error.output.payload.error,
			},
		);
	}
	let unhandledError: Boom.Boom;
	if (error instanceof ZodError) {
		unhandledError = Boom.badRequest("Validation response error");
	} else {
		unhandledError = Boom.boomify(error as Error, {
			statusCode: 500,
			message: (meta?.message as string) || "Internal Server Error",
		});
	}
	// Context at the top level, like every other log line, so PostHog can
	// filter on `endpoint` directly.
	logger.error(
		{ err: error, requestId: randomUUID(), ...meta },
		unhandledError.message,
	);
	return Response.json(
		{ error: unhandledError.message },
		{
			status: unhandledError.output.statusCode,
			statusText: unhandledError.output.payload.error,
		},
	);
}
