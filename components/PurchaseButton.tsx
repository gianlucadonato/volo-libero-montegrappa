"use client";

import axios from "axios";
import { CreditCardIcon, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import posthog from "posthog-js";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import Login from "@/components/auth/Login";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import {
	type OnboardingStatus,
	onboardingErrorRedirect,
	onboardingRedirect,
} from "@/helpers/onboarding";
import type { Locale } from "@/i18n/config";

/**
 * Where an onboarding step started by this button comes back to: the
 * membership page, which then starts the checkout by itself (`autoStart`).
 */
const RESUME_CHECKOUT_URL = "/membership?checkout=1";

export default function PurchaseButton({
	isUser,
	onboarding,
	autoStart = false,
}: {
	isUser: boolean;
	/** The user's signup step: buying needs `complete`. */
	onboarding: OnboardingStatus;
	/** Start the checkout on mount, as if the button had been clicked. */
	autoStart?: boolean;
}) {
	const t = useTranslations("PurchaseButton");
	const locale = useLocale();
	const router = useRouter();
	const [isLoading, setIsLoading] = useState(false);
	const [open, setOpen] = useState(false);

	const handlePurchase = async () => {
		if (!isUser) {
			setOpen(true);
			return;
		}
		// The checkout would refuse anyway: go straight to the missing step,
		// which comes back here and carries on to payment.
		if (onboarding !== "complete") {
			router.push(onboardingRedirect(onboarding, RESUME_CHECKOUT_URL));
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
				onboardingErrorRedirect(
					error.response.data?.error,
					RESUME_CHECKOUT_URL,
				);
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

	// Back from the profile form (or the verification link): carry on where the
	// click left off. The ref keeps Strict Mode's double effect from creating
	// two Checkout Sessions, and dropping the query keeps the browser's back
	// button from Stripe from starting a new one.
	const started = useRef(false);
	// biome-ignore lint/correctness/useExhaustiveDependencies: runs once, on the first render that asks for it
	useEffect(() => {
		if (!autoStart || started.current) return;
		started.current = true;
		// Logged in from the dialog: the page came back with the query.
		setOpen(false);
		window.history.replaceState(null, "", window.location.pathname);
		handlePurchase();
	}, [autoStart]);

	return (
		<>
			<button
				type="button"
				onClick={handlePurchase}
				disabled={isLoading}
				className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-lime px-6 font-bold text-brand-ink transition-colors hover:bg-white focus-visible:ring-4 focus-visible:ring-brand-lime/50 focus-visible:outline-none disabled:cursor-wait disabled:opacity-70"
			>
				{isLoading ? (
					<Loader2 className="size-5 animate-spin" aria-hidden="true" />
				) : (
					<CreditCardIcon className="size-5" aria-hidden="true" />
				)}
				{t(isLoading ? "redirecting_to_checkout" : "submit")}
			</button>
			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent aria-label="Login dialog">
					{/* Every path out of the login (unverified email, signup, Google)
					    comes back here and carries on to payment. */}
					<Login callbackUrl={RESUME_CHECKOUT_URL} />
				</DialogContent>
			</Dialog>
		</>
	);
}
