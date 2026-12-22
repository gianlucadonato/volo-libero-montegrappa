"use client";

import { format } from "date-fns";
import {
	ArrowLeft,
	BadgeEuro,
	CalendarDays,
	Clock,
	Download,
	Info,
	Lock,
	MapPin,
	Maximize2,
	Navigation,
	Pencil,
	Users,
	X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { useMemo } from "react";
import AddToCalendarMenu from "@/components/events/AddToCalendarMenu";
import { authClient } from "@/lib/auth-client";
import { htmlToText } from "@/lib/event-calendar";
import {
	formatEventDay,
	formatEventDayShort,
	formatEventPrice,
	isEventPast,
} from "@/lib/event-format";
import { exportJsonAsXlsx } from "@/lib/export-xlsx";
import { cn } from "@/lib/utils";
import type { EventWithRegistrations } from "@/types";
import { SubscribeButton } from "./SubscribeButton";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "./ui/dialog";

export default function EventDetails({
	event,
}: {
	event: EventWithRegistrations;
}) {
	const t = useTranslations("EventCard");
	const locale = useLocale();
	const { data: session } = authClient.useSession();
	const isAdmin = session?.user?.role === "ADMIN";

	const participants = useMemo(
		() =>
			(event.registrations ?? [])
				.filter((r) => r.status !== "CANCELLED" && Boolean(r.user))
				.map((r) => ({ ...r.user, subscribedAt: r.createdAt })),
		[event.registrations],
	);

	const isPast = isEventPast(event);
	const isSoldOut = Boolean(
		event.maxAvailability && participants.length >= event.maxAvailability,
	);
	const seatsLeft = event.maxAvailability
		? Math.max(event.maxAvailability - participants.length, 0)
		: null;
	const cover = event.imageUrl || "/events/default.jpg";
	// An emptied rich-text editor still leaves markup like <p><br></p> behind.
	const information =
		event.information && htmlToText(event.information).trim()
			? event.information
			: null;
	const time = event.startTime
		? event.endTime
			? t("time_range", { start: event.startTime, end: event.endTime })
			: t("time_from", { start: event.startTime })
		: t("all_day");

	const exportExcel = () =>
		exportJsonAsXlsx(
			participants.map((participant) => ({
				Nome: participant.firstName,
				Cognome: participant.lastName,
				Email: participant.email,
				"Data Iscrizione": format(participant.subscribedAt, "dd/MM/yyyy HH:mm"),
			})),
			`partecipanti_${format(new Date(), "ddMMyyyy")}.xlsx`,
		);

	const subscribe = (
		<SubscribeButton
			className="h-12 w-full text-base"
			soldOut={isSoldOut}
			soldOutText={t("sold_out")}
			actionText1={t("join_event")}
			actionText2={t("registered")}
			event={event}
		/>
	);

	return (
		<article>
			{/* Hero: the cover whole (posters carry text), over a heavily blurred copy of itself. */}
			<section className="relative isolate overflow-hidden bg-brand-ink text-white">
				<Image
					src={cover}
					alt=""
					fill
					sizes="100vw"
					className="-z-20 scale-125 object-cover blur-3xl saturate-150"
				/>
				<div className="absolute inset-0 -z-10 bg-brand-ink/70" />

				<div className="mx-auto max-w-6xl px-4 py-8 md:py-12">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<Link
							href="/events"
							className="inline-flex items-center gap-2 text-sm font-semibold text-white/80 transition-colors hover:text-white"
						>
							<ArrowLeft className="size-4" aria-hidden="true" />
							{t("back_to_events")}
						</Link>
						{isAdmin && (
							<Link
								href={`/events/${event.id}/edit`}
								className="inline-flex h-9 items-center gap-2 rounded-full border border-white/30 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/10"
							>
								<Pencil className="size-4" aria-hidden="true" />
								{t("edit_event")}
							</Link>
						)}
					</div>

					<div className="mt-8 grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-12">
						<div className="min-w-0">
							<div className="flex flex-wrap gap-2">
								{isPast && (
									<span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
										{t("ended")}
									</span>
								)}
								{event.isMemberOnly && (
									<span className="inline-flex items-center gap-1 rounded-full bg-brand-lime px-3 py-1 text-xs font-bold text-brand-ink">
										<Lock className="size-3" aria-hidden="true" />
										{t("members_only")}
									</span>
								)}
							</div>
							<p className="mt-4 text-sm font-semibold tracking-[0.18em] text-brand-lime uppercase">
								{formatEventDay(event.eventDate, locale)}
							</p>
							<h1 className="mt-3 font-heading text-3xl leading-tight text-balance break-words uppercase md:text-5xl">
								{event.title}
							</h1>
							<ul className="mt-6 flex flex-col gap-2 text-white/85 sm:flex-row sm:flex-wrap sm:gap-x-6">
								<li className="flex items-center gap-2">
									<Clock
										className="size-5 shrink-0 text-brand-lime"
										aria-hidden="true"
									/>
									{time}
								</li>
								{event.location && (
									<li className="flex min-w-0 items-center gap-2">
										<MapPin
											className="size-5 shrink-0 text-brand-lime"
											aria-hidden="true"
										/>
										<span className="break-words">{event.location}</span>
									</li>
								)}
							</ul>
						</div>

						<CoverLightbox
							src={cover}
							title={event.title}
							label={t("view_cover")}
							closeLabel={t("close_cover")}
						/>
					</div>
				</div>
			</section>

			<div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 md:py-14 lg:grid-cols-[minmax(0,1fr)_22rem]">
				{/* First in the DOM so it comes right after the hero on phones. */}
				<aside className="lg:order-last">
					<div className="rounded-3xl border bg-card p-6 shadow-sm lg:sticky lg:top-24">
						<dl className="space-y-5">
							<Detail icon={CalendarDays} label={t("event_date")}>
								{formatEventDayShort(event.eventDate, locale)}
								{event.optionalDate && (
									<span className="block text-sm font-normal text-muted-foreground">
										{t("optional_date", {
											date: formatEventDayShort(event.optionalDate, locale),
										})}
									</span>
								)}
							</Detail>
							<Detail icon={Clock} label={t("event_time")}>
								{time}
							</Detail>
							{event.location && (
								<Detail icon={MapPin} label={t("event_location")}>
									{event.location}
									{event.locationUrl && (
										<a
											href={event.locationUrl}
											target="_blank"
											rel="noopener noreferrer"
											className="mt-1 flex w-fit items-center gap-1.5 text-sm font-semibold text-brand-navy underline-offset-4 hover:underline"
										>
											<Navigation className="size-4" aria-hidden="true" />
											{t("directions")}
										</a>
									)}
								</Detail>
							)}
							<Detail icon={BadgeEuro} label={t("event_price")}>
								{event.price
									? formatEventPrice(event.price, locale)
									: t("free")}
							</Detail>
							<Detail icon={Users} label={t("event_participants")}>
								{event.maxAvailability
									? t("participants_of", {
											count: participants.length,
											max: event.maxAvailability,
										})
									: t("participants_count", { count: participants.length })}
								{event.maxAvailability && (
									<span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted">
										<span
											className={cn(
												"block h-full rounded-full",
												isSoldOut ? "bg-red-500" : "bg-brand-green",
											)}
											style={{
												width: `${Math.min((participants.length / event.maxAvailability) * 100, 100)}%`,
											}}
										/>
									</span>
								)}
								{!isPast && seatsLeft !== null && seatsLeft > 0 && (
									<span className="mt-1 block text-sm font-normal text-muted-foreground">
										{t("seats_left", { count: seatsLeft })}
									</span>
								)}
								{participants.length > 0 && (
									<ParticipantsDialog
										participants={participants}
										isAdmin={isAdmin}
										onExport={exportExcel}
									/>
								)}
							</Detail>
						</dl>

						{!isPast && (
							<div className="mt-6 space-y-3 border-t pt-6">
								{subscribe}
								<div className="flex justify-center">
									<AddToCalendarMenu event={event} />
								</div>
							</div>
						)}
					</div>
				</aside>

				<div className="min-w-0 lg:order-first">
					<p className="text-sm font-semibold tracking-[0.18em] text-brand-navy uppercase">
						{t("about")}
					</p>
					<div
						className="prose prose-slate mt-4 max-w-none break-words prose-headings:font-bold prose-a:text-brand-navy prose-img:rounded-2xl"
						// biome-ignore lint/security/noDangerouslySetInnerHtml: written by admins through the event form.
						dangerouslySetInnerHTML={{ __html: event.description }}
					/>

					{information && (
						<div className="mt-10 rounded-3xl border border-brand-lime/60 bg-brand-lime/10 p-6 md:p-8">
							<h2 className="flex items-center gap-2 font-bold text-brand-ink">
								<Info className="size-5 text-brand-navy" aria-hidden="true" />
								{t("event_information")}
							</h2>
							<div
								className="prose prose-slate prose-sm mt-3 max-w-none break-words prose-a:text-brand-navy"
								// biome-ignore lint/security/noDangerouslySetInnerHtml: written by admins through the event form.
								dangerouslySetInnerHTML={{ __html: information }}
							/>
						</div>
					)}
				</div>
			</div>
		</article>
	);
}

function CoverLightbox({
	src,
	title,
	label,
	closeLabel,
}: {
	src: string;
	title: string;
	label: string;
	closeLabel: string;
}) {
	return (
		<Dialog>
			<DialogTrigger asChild>
				<button
					type="button"
					aria-label={label}
					className="group relative order-first aspect-4/3 cursor-zoom-in overflow-hidden rounded-3xl bg-black/25 ring-1 ring-white/15 transition hover:ring-white/40 focus-visible:ring-2 focus-visible:ring-brand-lime focus-visible:outline-none lg:order-last"
				>
					<Image
						src={src}
						alt={title}
						fill
						priority
						sizes="(max-width: 1024px) 100vw, 416px"
						className="object-contain"
					/>
					<span className="absolute right-3 bottom-3 flex size-9 items-center justify-center rounded-full bg-black/50 text-white opacity-80 transition group-hover:opacity-100">
						<Maximize2 className="size-4" aria-hidden="true" />
					</span>
				</button>
			</DialogTrigger>
			{/* Short enough to clear the sticky site header, which sits above dialogs. */}
			<DialogContent
				showCloseButton={false}
				className="h-[calc(100dvh-10rem)] w-[95vw] max-w-none border-none bg-transparent p-0 shadow-none ring-0 sm:max-w-none"
			>
				<DialogTitle className="sr-only">{title}</DialogTitle>
				<DialogDescription className="sr-only">{label}</DialogDescription>
				<Image
					src={src}
					alt={title}
					fill
					sizes="95vw"
					className="object-contain"
				/>
				<DialogClose
					aria-label={closeLabel}
					className="absolute top-0 right-0 flex size-10 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80 focus-visible:ring-2 focus-visible:ring-brand-lime focus-visible:outline-none"
				>
					<X className="size-5" aria-hidden="true" />
				</DialogClose>
			</DialogContent>
		</Dialog>
	);
}

function Detail({
	icon: Icon,
	label,
	children,
}: {
	icon: typeof CalendarDays;
	label: string;
	children: ReactNode;
}) {
	return (
		<div className="flex gap-3">
			<Icon
				className="mt-0.5 size-5 shrink-0 text-brand-navy"
				aria-hidden="true"
			/>
			<div className="min-w-0 flex-1">
				<dt className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
					{label}
				</dt>
				<dd className="mt-0.5 font-semibold break-words">{children}</dd>
			</div>
		</div>
	);
}

function ParticipantsDialog({
	participants,
	isAdmin,
	onExport,
}: {
	participants: {
		id?: string;
		firstName?: string | null;
		lastName?: string | null;
	}[];
	isAdmin: boolean;
	onExport: () => void;
}) {
	const t = useTranslations("EventCard");
	return (
		<Dialog>
			<DialogTrigger className="mt-1 block text-sm font-semibold text-brand-navy underline-offset-4 hover:underline">
				{t("show_participants")}
			</DialogTrigger>
			<DialogContent className="max-h-[80vh]">
				<DialogHeader>
					<DialogTitle className="flex items-center justify-between gap-4 pr-8">
						{t("participants_count", { count: participants.length })}
						{isAdmin && (
							<button
								type="button"
								onClick={onExport}
								className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-navy hover:underline"
							>
								<Download className="size-4" aria-hidden="true" />
								{t("export_csv")}
							</button>
						)}
					</DialogTitle>
					<DialogDescription className="sr-only">
						{t("event_participants")}
					</DialogDescription>
				</DialogHeader>
				<ul className="-mx-1 max-h-[60vh] divide-y overflow-y-auto px-1">
					{participants.map((user, index) => (
						<li key={user.id ?? index} className="py-2.5 text-sm">
							{user.firstName} {user.lastName}
						</li>
					))}
				</ul>
			</DialogContent>
		</Dialog>
	);
}
