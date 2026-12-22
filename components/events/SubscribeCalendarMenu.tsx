"use client";

import { CalendarSync, ChevronDown, Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { siteConfig } from "@/config/site";
import { env } from "@/env";
import { subscriptionUrls } from "@/lib/event-calendar";
import { cn } from "@/lib/utils";

/**
 * Subscribes a calendar app to the feed of every club event. `hero` is the
 * lime call to action on the dark events banner.
 */
export default function SubscribeCalendarMenu({
	variant = "default",
}: {
	variant?: "default" | "hero";
}) {
	const hero = variant === "hero";
	const t = useTranslations("EventCalendar");
	const urls = subscriptionUrls(env.NEXT_PUBLIC_APP_URL, siteConfig.name);

	const copyLink = async () => {
		try {
			await navigator.clipboard.writeText(urls.https);
			toast.success(t("link_copied"));
		} catch {
			toast.error(t("copy_failed"));
		}
	};

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					variant={hero ? "default" : "outline"}
					className={cn(
						"gap-2",
						hero &&
							"h-12 rounded-full bg-brand-lime px-6 font-bold text-brand-ink hover:bg-brand-lime/85 focus-visible:ring-4 focus-visible:ring-brand-lime/40",
					)}
				>
					<CalendarSync className={hero ? "size-5" : "size-4"} />
					{t("subscribe")}
					<ChevronDown className="size-4" />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align={hero ? "start" : "end"} className="max-w-72">
				<DropdownMenuLabel className="font-normal text-muted-foreground">
					{t("subscribe_description")}
				</DropdownMenuLabel>
				<DropdownMenuSeparator />
				<DropdownMenuItem asChild>
					<a href={urls.webcal}>{t("subscribe_apple")}</a>
				</DropdownMenuItem>
				<DropdownMenuItem asChild>
					<a href={urls.google} target="_blank" rel="noopener noreferrer">
						{t("subscribe_google")}
					</a>
				</DropdownMenuItem>
				<DropdownMenuItem asChild>
					<a href={urls.outlook} target="_blank" rel="noopener noreferrer">
						{t("subscribe_outlook")}
					</a>
				</DropdownMenuItem>
				<DropdownMenuSeparator />
				<DropdownMenuItem onSelect={copyLink}>
					<Copy className="size-4" />
					{t("copy_link")}
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
