import "server-only";

import type { BetterAuthOptions } from "better-auth";
import { env } from "@/env";

/** The sign-in providers offered next to email and password. */
export type SocialProvider = "google";

const googleEnabled = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

/** The providers with credentials in this environment, for the login UI. */
export function enabledSocialProviders(): SocialProvider[] {
	return googleEnabled ? ["google"] : [];
}

/**
 * better-auth's `socialProviders`, with only the configured ones. Google
 * verifies the email it returns, so a new account skips the verification
 * email and goes straight to the profile form.
 */
export function socialProvidersConfig(): NonNullable<
	BetterAuthOptions["socialProviders"]
> {
	if (!googleEnabled) return {};
	return {
		google: {
			clientId: env.GOOGLE_CLIENT_ID as string,
			clientSecret: env.GOOGLE_CLIENT_SECRET as string,
			prompt: "select_account",
			mapProfileToUser: (profile) => ({
				firstName: profile.given_name ?? "",
				lastName: profile.family_name ?? "",
			}),
		},
	};
}
