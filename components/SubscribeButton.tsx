"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader, StarIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import posthog from "posthog-js";
import { forwardRef, useContext, useEffect, useState } from "react";
import { registerToEvent } from "@/actions/registerToEvent";
import { Button, type ButtonProps } from "@/components/extendui/button";
import { ModalContext } from "@/components/modals/providers";
import { onboardingErrorRedirect } from "@/helpers/onboarding";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import type { EventWithRegistrations } from "@/types";

interface SubscribeButtonProps extends ButtonProps {
	event: EventWithRegistrations;
	actionText1: string;
	actionText2: string;
	initialStatus?: "subscribe" | "subscribed";
	/**
	 * Full event: no new registrations, but a registered user can still cancel,
	 * which is why this isn't simply `disabled`.
	 */
	soldOut?: boolean;
	/** Shown instead of actionText1 when the event is full. */
	soldOutText?: string;
	onSubscribe?: () => void;
	onUnsubscribe?: () => void;
}

export const SubscribeButton = forwardRef<
	HTMLButtonElement,
	SubscribeButtonProps
>(
	(
		{
			className,
			event,
			initialStatus,
			actionText1,
			actionText2,
			onSubscribe,
			onUnsubscribe,
			soldOut = false,
			soldOutText,
			disabled,
			...props
		},
		ref,
	) => {
		const [status, setStatus] = useState(initialStatus || "subscribe");
		const [isHovered, setIsHovered] = useState(false);
		const [isLoading, setIsLoading] = useState(false);
		const { data: session } = authClient.useSession();
		const { setShowSignInModal } = useContext(ModalContext);
		const { setShowMemberOnlyModal } = useContext(ModalContext);
		const router = useRouter();
		const pathname = usePathname();

		useEffect(() => {
			if (event && session) {
				const isRegistered = event.registrations?.find(
					(registration) =>
						registration.userId === session?.user.id &&
						registration.status === "REGISTERED",
				);
				setStatus(isRegistered ? "subscribed" : "subscribe");
			}
		}, [event, session]);

		const onClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
			e.stopPropagation();
			setIsLoading(true);
			if (!session) {
				setIsLoading(false);
				setShowSignInModal(true);
				return;
			}
			const res = await registerToEvent(
				event.id,
				status === "subscribe" ? "REGISTERED" : "CANCELLED",
			);
			if (res.status === "error") {
				setIsLoading(false);
				if (res.code === 409) {
					setShowMemberOnlyModal(true);
				}
				const onboardingHref =
					res.code === 403 && onboardingErrorRedirect(res.message, pathname);
				if (onboardingHref) {
					router.push(onboardingHref);
					return;
				}
				console.error(res.message);
				return;
			}
			posthog.capture("event_registration_updated", {
				event_id: event.id,
				registration_status:
					status === "subscribe" ? "registered" : "cancelled",
				is_member_only: event.isMemberOnly,
			});
			if (status === "subscribe") {
				onSubscribe && (await onSubscribe());
				setStatus("subscribed");
			} else {
				onUnsubscribe && (await onUnsubscribe());
				setStatus("subscribe");
			}
			setIsLoading(false);
		};

		const blocked = soldOut && status === "subscribe";

		return (
			<Button
				ref={ref}
				onClick={onClick}
				onMouseEnter={() => setIsHovered(true)}
				onMouseLeave={() => setIsHovered(false)}
				disabled={isLoading || disabled || blocked}
				{...props}
				className={cn(
					"h-11 overflow-hidden rounded-full px-6 font-bold shadow-none focus-visible:ring-4 focus-visible:ring-brand-navy/40",
					status === "subscribe"
						? "bg-brand-navy text-white hover:bg-brand-ink"
						: "bg-brand-lime/30 text-brand-ink hover:bg-brand-lime/45",
					className,
				)}
			>
				<AnimatePresence mode="wait">
					{status === "subscribed" && !isLoading && (
						<motion.span
							key={status}
							initial={{ y: -50 }}
							animate={{ y: 0 }}
							style={{ display: "flex", alignItems: "center" }}
						>
							{actionText2}
							<Check className="ml-2 size-4" />
						</motion.span>
					)}

					{isLoading && <Loader className="animate-spin" size="19" />}

					{status === "subscribe" && !isLoading && (
						<motion.span
							key={status}
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							style={{ display: "flex", alignItems: "center" }}
						>
							<span className="mr-1">
								{blocked && soldOutText ? soldOutText : actionText1}
							</span>
							{!blocked && (
								<motion.div
									initial={{ x: 0 }}
									animate={{ x: isHovered ? 4 : 0 }}
									transition={{ duration: 0.3 }}
								>
									<StarIcon className="ml-1 size-4" />
								</motion.div>
							)}
						</motion.span>
					)}
				</AnimatePresence>
			</Button>
		);
	},
);

SubscribeButton.displayName = "SubscribeButton";
