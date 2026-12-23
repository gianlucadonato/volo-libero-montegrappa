import { withPostHogConfig } from "@posthog/nextjs-config";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { legacyRedirects } from "./config/legacy-redirects";

const nextConfig: NextConfig = {
	// Emit a self-contained server bundle (.next/standalone) so the production
	// image ships only traced runtime deps instead of the full node_modules.
	output: "standalone",
	// Version skew protection: a tab still running the previous deploy does a
	// full reload on its next navigation instead of requesting chunks the new
	// image no longer has (ChunkLoadError in PostHog after each deploy). The
	// commit SHA is passed by the image build; local builds go without.
	deploymentId: process.env.GIT_COMMIT_SHA || undefined,
	// BlockNote's server renderer imports its React package, which Next refuses
	// to bundle for the server ("export *" in a client boundary). Loaded from
	// node_modules at runtime instead, and still traced into standalone.
	serverExternalPackages: ["@blocknote/server-util"],
	// The Docker image build skips Next's type check: the 2-core / ~8GB runner
	// OOMs when the checker starts while the bundler still holds its heap. Types are
	// already checked on every PR (`pnpm typecheck` and the CI build job), so
	// nothing reaches main unchecked. Read from process.env: see below.
	typescript: {
		ignoreBuildErrors: process.env.SKIP_NEXT_TYPECHECK === "1",
	},
	experimental: {
		// Next buffers request bodies for proxy.ts and cuts them at 10 MB by
		// default. Gallery photos can be 20 MB (GALLERY_PHOTO_MAX_UPLOAD_MB).
		proxyClientMaxBodySize: "22mb",
		// Keep class and function names in the server bundle, so logged errors
		// and stack traces stay readable (Turbopack's minifier turned a Stripe
		// error's type into "n"). The browser bundle is still minified, and on
		// a long-running container the bigger server bundle costs nothing.
		serverMinification: false,
	},
	images: {
		remotePatterns: [
			{
				protocol: "https",
				hostname: "avatars.githubusercontent.com",
			},
			{
				protocol: "https",
				hostname: "lh3.googleusercontent.com",
			},
			{
				protocol: "https",
				hostname: "randomuser.me",
			},
			{
				protocol: "https",
				hostname: "www.elmeteo.it",
			},
			{
				protocol: "https",
				hostname: "vlm-xc-public.s3.eu-central-1.amazonaws.com",
			},
		],
	},
	allowedDevOrigins: [
		"local.infinicloud.net",
		"http://local.infinicloud.net",
		"https://local.infinicloud.net",
	],
	async redirects() {
		return legacyRedirects;
	},
	async headers() {
		return [
			{
				source: "/api/:path*",
				headers: [
					{ key: "Access-Control-Allow-Origin", value: "*" },
					{
						key: "Access-Control-Allow-Methods",
						value: "GET, POST, PUT, PATCH, DELETE, OPTIONS",
					},
					{
						key: "Access-Control-Allow-Headers",
						value:
							"Authorization, Content-Type, X-Requested-With, Accept, Origin",
					},
				],
			},
		];
	},
};

const withNextIntl = createNextIntlPlugin();

// Upload the browser source maps to PostHog so error stack traces point at the
// original code. Only when a personal API key is set: the CI image build passes
// one as a BuildKit secret, while local builds and builds without it stay as
// they were. Read from process.env, not @/env: next.config runs before the app.
const posthogPersonalApiKey = process.env.POSTHOG_PERSONAL_API_KEY;

export default posthogPersonalApiKey
	? withPostHogConfig(withNextIntl(nextConfig), {
			personalApiKey: posthogPersonalApiKey,
			projectId: process.env.POSTHOG_PROJECT_ID,
			// The API host, not the ingestion one the browser sends events to:
			// https://eu.i.posthog.com -> https://eu.posthog.com.
			host: process.env.NEXT_PUBLIC_POSTHOG_HOST?.replace(
				".i.posthog.com",
				".posthog.com",
			),
			sourcemaps: {
				releaseName: "volo-libero-montegrappa",
				// No .git inside the Docker build, so CI passes the commit SHA.
				releaseVersion: process.env.GIT_COMMIT_SHA,
				// The maps are uploaded, then deleted: never served publicly.
				deleteAfterUpload: true,
				// A PostHog hiccup or a bad key must not block a deploy.
				failOnError: false,
			},
		})
	: withNextIntl(nextConfig);
