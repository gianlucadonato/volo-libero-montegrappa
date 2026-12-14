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

/** Subscribes a calendar app to the feed of every club event. */
export default function SubscribeCalendarMenu() {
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
				<Button variant="outline" className="gap-2">
					<CalendarSync className="size-4" />
					{t("subscribe")}
					<ChevronDown className="size-4" />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="max-w-72">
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
