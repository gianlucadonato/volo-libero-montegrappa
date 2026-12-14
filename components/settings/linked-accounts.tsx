"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
	SOCIAL_PROVIDER_LABELS,
	SocialProviderIcon,
} from "@/components/auth/SocialLogin";
import { useSocialProviders } from "@/components/auth/SocialProvidersContext";
import { SectionColumns } from "@/components/dashboard/section-columns";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import type { SocialProvider } from "@/lib/social-providers";

const ACCOUNTS_QUERY_KEY = ["auth", "accounts"];

/** Errors better-auth reports back to this page after a failed link. */
const KNOWN_ERRORS = ["account_already_linked_to_different_user"] as const;

/**
 * Connects Google or Apple to the signed-in account, so the user can sign in
 * with them from then on, and disconnects them. better-auth refuses to remove
 * the last way in, so the button is disabled then.
 */
export function LinkedAccountsSection() {
	const providers = useSocialProviders();
	const t = useTranslations("SettingsPage.linked_accounts");
	const searchParams = useSearchParams();
	const queryClient = useQueryClient();
	const [pending, setPending] = useState<SocialProvider | null>(null);

	const { data: accounts, isPending } = useQuery({
		queryKey: ACCOUNTS_QUERY_KEY,
		queryFn: async () => {
			const { data, error } = await authClient.listAccounts();
			if (error) throw error;
			return data;
		},
		enabled: providers.length > 0,
	});

	const error = searchParams.get("error");
	useEffect(() => {
		if (!error) return;
		const key = (KNOWN_ERRORS as readonly string[]).includes(error)
			? (error as (typeof KNOWN_ERRORS)[number])
			: "unknown";
		const timer = setTimeout(() =>
			toast.error(t("errors.title"), {
				description: t(`errors.${key}`),
				duration: 15000,
			}),
		);
		return () => clearTimeout(timer);
	}, [error, t]);

	if (providers.length === 0) return null;

	async function link(provider: SocialProvider) {
		setPending(provider);
		const { error } = await authClient.linkSocial({
			provider,
			callbackURL: "/settings",
			errorCallbackURL: "/settings",
		});
		// On success the browser is already leaving for the provider.
		if (error) {
			setPending(null);
			toast.error(t("errors.title"), {
				description: error.message || t("errors.unknown"),
			});
		}
	}

	async function unlink(provider: SocialProvider) {
		const account = accounts?.find((a) => a.providerId === provider);
		if (!account) return;
		setPending(provider);
		const { error } = await authClient.unlinkAccount({ accountId: account.id });
		setPending(null);
		if (error) {
			toast.error(t("errors.title"), {
				// Unlinking wants a recent sign-in (better-auth's fresh session).
				description:
					error.code === "SESSION_NOT_FRESH"
						? t("errors.session_not_fresh")
						: error.message || t("errors.unknown"),
			});
			return;
		}
		toast.success(
			t("unlinked", { provider: SOCIAL_PROVIDER_LABELS[provider] }),
		);
		await queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY });
	}

	const linked = new Set(accounts?.map((account) => account.providerId));
	const onlyOneWayIn = (accounts?.length ?? 0) <= 1;

	return (
		<SectionColumns title={t("title")} description={t("description")}>
			<div className="flex flex-col divide-y rounded-xl border">
				{providers.map((provider) => {
					const isLinked = linked.has(provider);
					return (
						<div
							key={provider}
							className="flex items-center justify-between gap-4 p-4"
						>
							<div className="flex items-center gap-3">
								<SocialProviderIcon provider={provider} className="size-5" />
								<div className="flex flex-col">
									<span className="text-[15px] font-medium">
										{SOCIAL_PROVIDER_LABELS[provider]}
									</span>
									{isLinked && (
										<span className="flex items-center gap-1 text-sm text-muted-foreground">
											<Check className="size-3.5" />
											{t("connected")}
										</span>
									)}
								</div>
							</div>
							{isPending ? (
								<Loader2 className="size-4 animate-spin text-muted-foreground" />
							) : isLinked ? (
								<Button
									variant="outline"
									disabled={pending !== null || onlyOneWayIn}
									title={onlyOneWayIn ? t("last_account") : undefined}
									onClick={() => unlink(provider)}
								>
									{pending === provider && (
										<Loader2 className="mr-2 size-4 animate-spin" />
									)}
									{t("disconnect")}
								</Button>
							) : (
								<Button
									variant="outline"
									disabled={pending !== null}
									onClick={() => link(provider)}
								>
									{pending === provider && (
										<Loader2 className="mr-2 size-4 animate-spin" />
									)}
									{t("connect")}
								</Button>
							)}
						</div>
					);
				})}
			</div>
		</SectionColumns>
	);
}
