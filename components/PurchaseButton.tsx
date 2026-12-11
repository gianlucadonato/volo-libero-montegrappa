"use client";

import axios from "axios";
import { CreditCardIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import posthog from "posthog-js";
import { useState } from "react";
import { toast } from "sonner";
import Login from "@/components/auth/Login";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { onboardingErrorRedirect } from "@/helpers/onboarding";
import type { Locale } from "@/i18n/config";

export default function PurchaseButton({
	isDisabled,
	isUser,
}: {
	isDisabled?: boolean;
	isUser?: boolean;
}) {
	const t = useTranslations("PurchaseButton");
	const locale = useLocale();
	const router = useRouter();
	const pathname = usePathname();
	const [isLoading, setIsLoading] = useState(false);
	const [open, setOpen] = useState(false);

	const handlePurchase = async () => {
		if (!isUser) {
			setOpen(true);
			return;
		}
		setIsLoading(true);
		try {
			const { data } = await axios.post("/api/stripe/checkout", {
				locale: locale as Locale,
			});
			const url: unknown = data?.result?.url;
			if (!data?.ok || typeof url !== "string") {
				throw new Error("Checkout session has no redirect URL");
			}
			posthog.capture("membership_checkout_started", {
				locale,
			});
			// The server already created the Checkout Session: following its hosted
			// URL is all the redirect needs, no Stripe.js or publishable key. The
			// button stays in its loading state while the browser navigates away.
			window.location.assign(url);
		} catch (error) {
			setIsLoading(false);
			// Sales were closed while the page was open: refresh to show it.
			if (
				axios.isAxiosError(error) &&
				error.response?.status === 403 &&
				error.response.data?.error === "SALES_CLOSED"
			) {
				toast.info(t("sales_closed"));
				router.refresh();
				return;
			}
			// An unverified email or incomplete profile is refused with 403: send
			// the user to the step that fixes it instead of failing silently.
			const onboardingHref =
				axios.isAxiosError(error) &&
				error.response?.status === 403 &&
				onboardingErrorRedirect(error.response.data?.error, pathname);
			if (onboardingHref) {
				router.push(onboardingHref);
				return;
			}
			// Already a member (a stale or second tab): refresh so the page shows it.
			if (axios.isAxiosError(error) && error.response?.status === 409) {
				toast.info(t("already_member"));
				router.refresh();
				return;
			}
			posthog.captureException(error);
			toast.error(t("checkout_error"));
		}
	};

	return (
		<>
			<Button
				onClick={handlePurchase}
				disabled={isDisabled || isLoading}
				size="lg"
				className="rounded-lg bg-linear-to-r from-amber-500 to-amber-600 px-8 py-4 font-bold text-white shadow-md transition-all duration-200 hover:scale-[1.02] hover:from-amber-600 hover:to-amber-700 disabled:cursor-not-allowed disabled:from-gray-400 disabled:to-gray-500 disabled:hover:scale-100"
			>
				{isLoading ? (
					t("redirecting_to_checkout")
				) : (
					<>
						<CreditCardIcon className="mr-2 size-4" /> {t("submit")}
					</>
				)}
			</Button>
			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent aria-label="Login dialog">
					<Login />
				</DialogContent>
			</Dialog>
		</>
	);
}
