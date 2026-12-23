"use client";

import { unstable_isUnrecognizedActionError as isUnrecognizedActionError } from "next/navigation";
import { useTranslations } from "next-intl";
import posthog from "posthog-js";
import { useCallback } from "react";
import { toast } from "sonner";

/**
 * Shows why a server action call failed.
 *
 * A tab opened before a deploy can call an action the new build no longer has.
 * Trying again never helps there, so the message asks for a reload, and leaves
 * it to the user: reloading on our own would drop what they typed. Any other
 * error shows the caller's message and goes to PostHog, which does not see
 * errors that are caught.
 */
export function useActionError() {
	const t = useTranslations("ActionError");
	return useCallback(
		(error: unknown, title: string, description?: string) => {
			if (isUnrecognizedActionError(error)) {
				toast.error(t("outdated_title"), {
					id: "outdated-page",
					description: t("outdated_description"),
					duration: Number.POSITIVE_INFINITY,
					action: {
						label: t("reload"),
						onClick: () => window.location.reload(),
					},
				});
				return;
			}
			posthog.captureException(error);
			toast.error(title, { description });
		},
		[t],
	);
}
