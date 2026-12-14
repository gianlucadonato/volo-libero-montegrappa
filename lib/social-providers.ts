import "server-only";

import { createPrivateKey, sign } from "node:crypto";
import type { BetterAuthOptions } from "better-auth";
import { env } from "@/env";

/** The sign-in providers offered next to email and password. */
export type SocialProvider = "google" | "apple";

/**
 * A full name split into the first and last name the profile stores. Only
 * Apple needs it: it hands over the name joined, and only at the first
 * authorization. The user can fix a wrong split in the profile form, which
 * asks for both anyway before the account can be used.
 */
export function splitFullName(name: string | undefined) {
	const [firstName = "", ...rest] = (name ?? "").trim().split(/\s+/);
	return { firstName, lastName: rest.join(" ") };
}

// Apple's client secret is a JWT signed with the key from the developer
// account, valid for at most six months. It is minted here and renewed well
// before it expires, so a long-running server never ends up with a stale one.
const APPLE_SECRET_LIFETIME_S = 60 * 60 * 24 * 150;
const APPLE_SECRET_RENEW_AFTER_S = 60 * 60 * 24 * 120;

let appleSecret: { value: string; issuedAt: number } | undefined;

function base64url(input: string | Buffer) {
	return Buffer.from(input).toString("base64url");
}

export function signAppleClientSecret({
	teamId,
	keyId,
	clientId,
	privateKey,
	now = Math.floor(Date.now() / 1000),
}: {
	teamId: string;
	keyId: string;
	clientId: string;
	privateKey: string;
	now?: number;
}) {
	const header = base64url(JSON.stringify({ alg: "ES256", kid: keyId }));
	const payload = base64url(
		JSON.stringify({
			iss: teamId,
			iat: now,
			exp: now + APPLE_SECRET_LIFETIME_S,
			aud: "https://appleid.apple.com",
			sub: clientId,
		}),
	);
	const signature = sign("sha256", Buffer.from(`${header}.${payload}`), {
		// Env vars cannot hold newlines everywhere, so `\n` is accepted too.
		key: createPrivateKey(privateKey.replace(/\\n/g, "\n")),
		dsaEncoding: "ieee-p1363",
	});
	return `${header}.${payload}.${base64url(signature)}`;
}

function appleClientSecret() {
	const now = Math.floor(Date.now() / 1000);
	if (!appleSecret || now - appleSecret.issuedAt > APPLE_SECRET_RENEW_AFTER_S) {
		appleSecret = {
			issuedAt: now,
			value: signAppleClientSecret({
				teamId: env.APPLE_TEAM_ID as string,
				keyId: env.APPLE_KEY_ID as string,
				clientId: env.APPLE_CLIENT_ID as string,
				privateKey: env.APPLE_PRIVATE_KEY as string,
				now,
			}),
		};
	}
	return appleSecret.value;
}

const googleEnabled = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
const appleEnabled = Boolean(
	env.APPLE_CLIENT_ID &&
		env.APPLE_TEAM_ID &&
		env.APPLE_KEY_ID &&
		env.APPLE_PRIVATE_KEY,
);

/** The providers with credentials in this environment, for the login UI. */
export function enabledSocialProviders(): SocialProvider[] {
	return [
		...(googleEnabled ? (["google"] as const) : []),
		...(appleEnabled ? (["apple"] as const) : []),
	];
}

/**
 * better-auth's `socialProviders`, with only the configured ones. Both
 * providers verify the email they return, so a new account skips the
 * verification email and goes straight to the profile form.
 */
export function socialProvidersConfig(): NonNullable<
	BetterAuthOptions["socialProviders"]
> {
	return {
		...(googleEnabled && {
			google: {
				clientId: env.GOOGLE_CLIENT_ID as string,
				clientSecret: env.GOOGLE_CLIENT_SECRET as string,
				prompt: "select_account",
				mapProfileToUser: (profile) => ({
					firstName: profile.given_name ?? "",
					lastName: profile.family_name ?? "",
				}),
			},
		}),
		...(appleEnabled && {
			apple: {
				clientId: env.APPLE_CLIENT_ID as string,
				// A getter, read at every token exchange, so the secret is renewed.
				get clientSecret() {
					return appleClientSecret();
				},
				mapProfileToUser: (profile) => splitFullName(profile.name),
			},
		}),
	};
}
