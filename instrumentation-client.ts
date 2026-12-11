import posthog from "posthog-js";
import {
	guardDomAgainstTranslation,
	reloadOnStaleChunk,
} from "@/lib/browser-guards";

// Before anything else, so React hydrates with them in place.
guardDomAgainstTranslation();
reloadOnStaleChunk();

const projectToken = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;

// The dev server never reports to PostHog. There is a single project, so
// `pnpm dev` used to send its pageviews, replays and exceptions there, and
// half the issues in error tracking came from localhost. Deployed builds
// (production and preview, whose traffic the $host test filter excludes)
// run with NODE_ENV=production. Server logs have their own switch,
// OTEL_EXPORTER_ENABLED. Calls to posthog.capture() stay safe without init.
const isDevServer = process.env.NODE_ENV === "development";

if (!isDevServer && projectToken && host) {
	posthog.init(projectToken, {
		api_host: host,
		defaults: "2026-01-30",
		capture_exceptions: true,
	});
}
