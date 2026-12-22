"use client";

import { Clock, Lock, MapPin, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";
import { htmlToText } from "@/lib/event-calendar";
import {
	eventDateParts,
	formatEventDay,
	formatEventPrice,
	isEventPast,
} from "@/lib/event-format";
import { cn } from "@/lib/utils";
import type { EventWithRegistrations } from "@/types";
import { SubscribeButton } from "./SubscribeButton";

/**
 * An event in the list. The title link is stretched over the whole card, so
 * the card is one link while the subscribe button above it stays a separate
 * control (a button can't sit inside a link).
 *
 * `featured` is the wide card for the next event at the top of the list.
 */
export default function EventCard({
	event,
	featured = false,
	priority = false,
}: {
	event: EventWithRegistrations;
	featured?: boolean;
	priority?: boolean;
}) {
	const t = useTranslations("EventCard");
	const locale = useLocale();

	const participants = useMemo(
		() =>
			(event.registrations ?? []).filter((r) => r.status !== "CANCELLED")
				.length,
		[event.registrations],
	);

	const isPast = isEventPast(event);
	const isSoldOut = Boolean(
		event.maxAvailability && participants >= event.maxAvailability,
	);
	const date = eventDateParts(event.eventDate, locale);
	const excerpt = htmlToText(event.description).replace(/\s+/g, " ");
	const time = event.startTime
		? event.endTime
			? t("time_range", { start: event.startTime, end: event.endTime })
			: t("time_from", { start: event.startTime })
		: null;

	return (
		<article
			className={cn(
				"group relative isolate flex flex-col overflow-hidden rounded-3xl border bg-card shadow-sm transition-shadow focus-within:ring-4 focus-within:ring-brand-navy/30 hover:shadow-lg",
				featured && "lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]",
			)}
		>
			<div
				className={cn(
					"relative aspect-16/10 overflow-hidden bg-muted",
					featured && "lg:aspect-auto lg:min-h-96",
				)}
			>
				<Image
					src={event.imageUrl || "/events/default.jpg"}
					alt=""
					fill
					priority={priority}
					sizes={
						featured
							? "(max-width: 1024px) 100vw, 640px"
							: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 360px"
					}
					className={cn(
						"object-cover transition-transform duration-500 group-hover:scale-105",
						isPast && "saturate-50",
					)}
				/>
				<div className="absolute inset-0 bg-linear-to-b from-black/35 via-transparent to-transparent" />

				<div className="absolute top-4 left-4 flex min-w-14 flex-col items-center rounded-2xl bg-white px-3 py-2 text-brand-ink shadow-md">
					<span className="font-heading text-2xl leading-none">{date.day}</span>
					<span className="mt-1 text-xs font-semibold tracking-wider uppercase">
						{date.month}
					</span>
				</div>

				<div className="absolute top-4 right-4 flex flex-col items-end gap-2">
					<span
						className={cn(
							"rounded-full px-3 py-1 text-xs font-bold shadow-sm",
							event.price
								? "bg-white text-brand-ink"
								: "bg-brand-lime text-brand-ink",
						)}
					>
						{event.price ? formatEventPrice(event.price, locale) : t("free")}
					</span>
					{event.isMemberOnly && (
						<span className="inline-flex items-center gap-1 rounded-full bg-brand-navy px-3 py-1 text-xs font-bold text-white shadow-sm">
							<Lock className="size-3" aria-hidden="true" />
							{t("members_only")}
						</span>
					)}
				</div>

				{isPast && (
					<span className="absolute bottom-4 left-4 rounded-full bg-black/65 px-3 py-1 text-xs font-semibold text-white">
						{t("ended")}
					</span>
				)}
			</div>

			<div className={cn("flex flex-1 flex-col p-5", featured && "lg:p-8")}>
				<p className="text-xs font-semibold tracking-[0.14em] text-brand-navy uppercase">
					{formatEventDay(event.eventDate, locale)}
				</p>
				<h3
					className={cn(
						"mt-2 font-bold leading-snug text-balance break-words",
						featured
							? "font-heading text-2xl uppercase md:text-3xl"
							: "line-clamp-2 text-lg",
					)}
				>
					<Link
						href={`/events/${event.id}`}
						className="after:absolute after:inset-0 focus-visible:outline-none"
					>
						{event.title}
					</Link>
				</h3>

				<ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
					{time && (
						<li className="flex items-center gap-2">
							<Clock
								className="size-4 shrink-0 text-brand-navy"
								aria-hidden="true"
							/>
							{time}
						</li>
					)}
					{event.location && (
						<li className="flex items-center gap-2">
							<MapPin
								className="size-4 shrink-0 text-brand-navy"
								aria-hidden="true"
							/>
							<span className="truncate">{event.location}</span>
						</li>
					)}
					{participants > 0 && (
						<li className="flex items-center gap-2">
							<Users
								className="size-4 shrink-0 text-brand-navy"
								aria-hidden="true"
							/>
							{event.maxAvailability
								? t("participants_of", {
										count: participants,
										max: event.maxAvailability,
									})
								: t("participants_count", { count: participants })}
							{isSoldOut && !isPast && (
								<span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">
									{t("sold_out")}
								</span>
							)}
						</li>
					)}
				</ul>

				{excerpt && (
					<p
						className={cn(
							"mt-3 text-sm leading-relaxed text-muted-foreground",
							featured ? "line-clamp-4" : "line-clamp-2",
						)}
					>
						{excerpt}
					</p>
				)}

				{!isPast && (
					<div className="relative z-10 mt-auto pt-5">
						<SubscribeButton
							className={cn("w-full", featured && "sm:w-auto")}
							soldOut={isSoldOut}
							soldOutText={t("sold_out")}
							actionText1={t("join_event")}
							actionText2={t("registered")}
							event={event}
						/>
					</div>
				)}
			</div>
		</article>
	);
}
