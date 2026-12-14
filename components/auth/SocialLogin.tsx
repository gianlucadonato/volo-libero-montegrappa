"use client";

import { Loader2 } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useSocialProviders } from "@/components/auth/SocialProvidersContext";
import Icons from "@/components/custom-icons";
import { Button } from "@/components/ui/button";
import { isSafeCallbackUrl, withCallbackUrl } from "@/helpers/authRedirect";
import { authClient } from "@/lib/auth-client";
import type { SocialProvider } from "@/lib/social-providers";

export const SOCIAL_PROVIDER_LABELS: Record<SocialProvider, string> = {
	google: "Google",
	apple: "Apple",
};

export function SocialProviderIcon({
	provider,
	className,
}: {
	provider: SocialProvider;
	className?: string;
}) {
	const Icon = provider === "google" ? Icons.google : Icons.apple;
	return <Icon className={className} />;
}

/**
 * The OAuth error codes better-auth appends to the error URL that deserve
 * their own message; anything else gets the generic one.
 */
const KNOWN_ERRORS = [
	"account_not_linked",
	"unable_to_create_session",
	"email_not_found",
] as const;

/** Turns `?error=` from a failed Google/Apple round trip into a toast. */
function useSocialErrorToast() {
	const searchParams = useSearchParams();
	const t = useTranslations("SocialLogin.errors");
	const error = searchParams.get("error");

	useEffect(() => {
		if (!error) return;
		const key = (KNOWN_ERRORS as readonly string[]).includes(error)
			? (error as (typeof KNOWN_ERRORS)[number])
			: "unknown";
		// Deferred: a toast fired during the first render is dropped.
		const timer = setTimeout(() =>
			toast.error(t("title"), { description: t(key), duration: 15000 }),
		);
		return () => clearTimeout(timer);
	}, [error, t]);
}

/**
 * "Continue with Google / Apple" buttons for the login and signup pages and
 * the sign-in modal. Renders nothing when no provider is configured.
 *
 * A new account lands on the profile form, like an email signup after the
 * verification link; an existing one goes where the user was headed.
 */
export function SocialLogin({ defaultTarget }: { defaultTarget: string }) {
	const providers = useSocialProviders();
	const searchParams = useSearchParams();
	const pathname = usePathname();
	const t = useTranslations("SocialLogin");
	const [pending, setPending] = useState<SocialProvider | null>(null);
	useSocialErrorToast();

	if (providers.length === 0) return null;

	async function signIn(provider: SocialProvider) {
		const fromQuery = searchParams.get("callbackUrl");
		const target =
			fromQuery && isSafeCallbackUrl(fromQuery) ? fromQuery : defaultTarget;
		// Back to the login page on failure, still headed for the same place;
		// from a modal that is the page the user was reading.
		const errorTarget = isSafeCallbackUrl(pathname) ? pathname : target;

		setPending(provider);
		const { error } = await authClient.signIn.social({
			provider,
			callbackURL: target,
			newUserCallbackURL: withCallbackUrl("/profile/edit", target),
			errorCallbackURL: withCallbackUrl("/login", errorTarget),
		});
		// On success the browser is already leaving for the provider.
		if (error) {
			setPending(null);
			toast.error(t("errors.title"), {
				description: error.message || t("errors.unknown"),
			});
		}
	}

	return (
		<div className="grid gap-4">
			<div className="relative">
				<div className="absolute inset-0 flex items-center">
					<span className="w-full border-t" />
				</div>
				<div className="relative flex justify-center text-xs uppercase">
					<span className="bg-background px-2 text-muted-foreground">
						{t("or_continue_with")}
					</span>
				</div>
			</div>
			<div className="grid gap-2">
				{providers.map((provider) => (
					<Button
						key={provider}
						type="button"
						variant="outline"
						disabled={pending !== null}
						onClick={() => signIn(provider)}
					>
						{pending === provider ? (
							<Loader2 className="mr-2 size-4 animate-spin" />
						) : (
							<SocialProviderIcon provider={provider} className="mr-2 size-4" />
						)}
						{t("continue_with", { provider: SOCIAL_PROVIDER_LABELS[provider] })}
					</Button>
				))}
			</div>
		</div>
	);
}
