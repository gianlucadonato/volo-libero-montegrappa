import { compare } from "bcryptjs";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { bearer } from "better-auth/plugins";
import { sendResetPasswordEmail } from "@/emails/sendResetPasswordEmail";
import { sendVerifyEmail, verifyEmailLanguage } from "@/emails/sendVerifyEmail";
import { env } from "@/env";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { socialProvidersConfig } from "@/lib/social-providers";
import type { UserRole } from "@/prisma/generated/enums";
import getUserById from "./actions/getUserById";

export const additionalFields = {
	firstName: {
		type: "string" as const,
		required: true,
	},
	lastName: {
		type: "string" as const,
		required: true,
	},
	role: {
		type: ["USER", "ADMIN"] as UserRole[],
		required: false,
		defaultValue: "USER",
		input: false, // don't allow user to set role
	},
};

const baseURL =
	env.BETTER_AUTH_URL ?? env.NEXTAUTH_URL ?? env.NEXT_PUBLIC_APP_URL;

const devTrustedOrigins =
	env.VLM_ENV === "production"
		? []
		: [
				"http://local.infinicloud.net:3000",
				"http://localhost:3000",
				"http://127.0.0.1:3000",
			];

const trustedOrigins = Array.from(
	new Set([
		baseURL,
		"https://*.vololiberomontegrappa.it",
		...devTrustedOrigins,
	]),
);

export const auth = betterAuth({
	baseURL,
	trustedOrigins,
	plugins: [bearer()],
	database: prismaAdapter(prisma, {
		provider: "postgresql",
	}),
	emailAndPassword: {
		enabled: true,
		// No session until the email is verified: signing up no longer logs the
		// user in, and signing in with an unverified email is refused (and resends
		// the link, see `emailVerification.sendOnSignIn`). Accounts created before
		// this was turned on are unverified too, so they verify at their next login.
		requireEmailVerification: true,
		password: {
			hash: async (password) => {
				return hashPassword(password);
			},
			verify: async ({ hash, password }) => {
				// Support both bcrypt (old pwd) and better-auth hashes
				if (hash.includes(":")) {
					return verifyPassword({ hash, password });
				}

				if (/^\$2[aby]\$\d{2}\$/.test(hash)) {
					return compare(password, hash);
				}

				return false;
			},
		},
		sendResetPassword: async ({ user, token }, _) => {
			const dbUser = await getUserById(user.id);
			if (!dbUser) return;
			await sendResetPasswordEmail({
				user: dbUser,
				token,
			});
		},
		// The reset link was delivered to the inbox, which proves the address as
		// well as the verification link would have.
		onPasswordReset: async ({ user }) => {
			if (user.emailVerified) return;
			await prisma.user.update({
				where: { id: user.id },
				data: { emailVerified: true },
			});
		},
	},
	emailVerification: {
		sendOnSignUp: true,
		sendOnSignIn: true,
		autoSignInAfterVerification: true,
		expiresIn: 60 * 60 * 24,
		sendVerificationEmail: async ({ user, url }, request) => {
			// Never fail the sign-up or sign-in over a mail hiccup: the account is
			// already there, and the verify page lets the user ask for a new link.
			try {
				await sendVerifyEmail({
					email: user.email,
					firstName: (user as { firstName?: string }).firstName || user.name,
					url,
					language: verifyEmailLanguage(request),
				});
			} catch (error) {
				logger.error(
					{ error, userId: user.id },
					"failed to send the verification email",
				);
			}
		},
	},
	socialProviders: socialProvidersConfig(),
	account: {
		accountLinking: {
			enabled: true,
			// Signing in with Google joins an existing account with the same email
			// even when that account's email is not verified yet: many accounts
			// from before verification became mandatory still are. Google has
			// verified the address, so better-auth marks the account verified on
			// the way. Accepted trade-off: if someone else registered that address
			// without proving it, they keep its password and share the account.
			requireLocalEmailVerified: false,
			// Linking from the settings page happens inside a session, so the
			// Google account's email may differ from the one registered here.
			allowDifferentEmails: true,
		},
	},
	user: {
		additionalFields,
	},
	databaseHooks: {
		session: {
			create: {
				// The one place every way in creates a session: password sign-in, the
				// auto sign-in after email verification, a reset. A deleted user
				// gets none, whichever path they come through.
				before: async (session) => {
					const user = await prisma.user.findUnique({
						where: { id: session.userId },
						select: { deletedAt: true },
					});
					if (user?.deletedAt) {
						logger.warn(
							{ userId: session.userId },
							"auth: session refused, account is deleted",
						);
						return false;
					}
				},
			},
		},
	},
	hooks: {
		before: createAuthMiddleware(async (context) => {
			// With email verification required, better-auth answers a signup for a
			// registered email with a fake success and mails nothing, so nobody can
			// probe which addresses have an account. For a club site we prefer to
			// tell the user to log in (or reset the password) instead of leaving
			// them waiting for an email that never comes.
			if (context.path === "/sign-up/email" && context.body?.email) {
				const existing = await prisma.user.findUnique({
					where: { email: (context.body.email as string).toLowerCase() },
					select: { id: true },
				});
				if (existing) {
					logger.info(
						{ userId: existing.id },
						"auth: sign-up refused, email already registered",
					);
					throw new APIError("UNPROCESSABLE_ENTITY", {
						code: "USER_ALREADY_EXISTS",
						message: "An account with this email already exists",
					});
				}
			}
			if (context.path === "/sign-in/email") {
				// Check soft-deleted users during sign-in
				if (context.body?.email) {
					// Lowercased like better-auth does: emails are stored lowercase.
					const user = await prisma.user.findUnique({
						where: { email: (context.body.email as string).toLowerCase() },
					});
					if (user?.deletedAt) {
						logger.warn(
							{ userId: user.id },
							"auth: sign-in refused, account is deleted",
						);
						throw new APIError("BAD_REQUEST", {
							message: "User account has been deleted",
						});
					}
				}
			}
		}),
		after: createAuthMiddleware(async (context) => logAuthEvent(context)),
	},
});

// The account lifecycle we want in the logs: who signed up, who could not sign
// in and why, resets and verifications. Session reads (get-session) are left
// out on purpose, they happen on every page load.
const AUDITED_AUTH_PATHS: Record<string, string> = {
	"/sign-up/email": "sign-up",
	"/sign-in/email": "sign-in",
	"/sign-in/social": "social sign-in started",
	"/callback/:id": "social sign-in",
	"/link-social": "social account link started",
	"/unlink-account": "social account unlink",
	"/sign-out": "sign-out",
	"/request-password-reset": "password reset requested",
	"/reset-password": "password reset",
	"/change-password": "password change",
	"/send-verification-email": "verification email requested",
	"/verify-email": "email verification",
	"/change-email": "email change",
	"/delete-user": "account deletion",
};

type AuthHookContext = Parameters<
	Parameters<typeof createAuthMiddleware>[0]
>[0];

function logAuthEvent(context: AuthHookContext) {
	const action = AUDITED_AUTH_PATHS[context.path];
	if (!action) return;

	const returned = context.context.returned;
	const userId =
		context.context.newSession?.user.id ?? context.context.session?.user.id;
	// The address someone typed, the only way to trace a failed sign-in or a
	// reset request back to a person. Never the password: it is not read here.
	const email =
		typeof context.body?.email === "string" ? context.body.email : undefined;

	// A failed endpoint hands its error to the hook instead of a response. Not
	// always an APIError: input validation fails with a plain Error that
	// carries the status, so match any Error.
	if (returned instanceof Error) {
		const failure = returned as Error & {
			statusCode?: number;
			body?: { code?: string; message?: string };
		};
		logger.warn(
			{
				authAction: action,
				userId,
				email,
				status: failure.statusCode,
				code: failure.body?.code,
				reason: failure.body?.message ?? failure.message,
			},
			`auth: ${action} failed`,
		);
		return;
	}
	logger.info(
		{ authAction: action, userId, email, provider: context.params?.id },
		`auth: ${action}`,
	);
}
