import { CalendarHeart, Plus } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import getEvents from "@/actions/getEvents";
import EventCard from "@/components/EventCard";
import EventsCalendar from "@/components/events/EventsCalendar";
import EventsViewToggle from "@/components/events/EventsViewToggle";
import SubscribeCalendarMenu from "@/components/events/SubscribeCalendarMenu";
import { highlightOnDark } from "@/components/Highlight";
import PageBanner from "@/components/PageBanner";
import { constructMetadata, siteConfig } from "@/config/site";
import { toCalendarEntries } from "@/lib/event-calendar";
import { isEventPast } from "@/lib/event-format";
import { parseEventsView } from "@/lib/events-view";
import { getSessionUser } from "@/lib/session";

export const metadata = constructMetadata({
	title: `Events - ${siteConfig.name}`,
	description: "Pagina eventi",
});

type Events = Awaited<ReturnType<typeof getEvents>>;

export default async function EventsPage({
	searchParams,
}: {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	const t = await getTranslations("EventsPage");
	const { view, mode, date } = parseEventsView(await searchParams);
	const [events, user] = await Promise.all([getEvents(), getSessionUser()]);
	const isAdmin = user?.role === "ADMIN";

	return (
		<div>
			<PageBanner
				title={highlightOnDark(t("header_title"))}
				subtitle={t("header_description")}
				image="/banners/events.webp"
			>
				<div>
					<SubscribeCalendarMenu variant="hero" />
				</div>
			</PageBanner>

			<div className="mx-auto max-w-6xl px-4 pt-8 pb-20">
				{/* Centered on phones, spread on wider screens. */}
				<div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
					<EventsViewToggle view={view} />
					{isAdmin && (
						<Link
							href="/events/new"
							className="inline-flex h-9 items-center gap-2 rounded-full bg-brand-navy px-4 text-sm font-bold text-white transition-colors hover:bg-brand-ink focus-visible:ring-4 focus-visible:ring-brand-navy/40 focus-visible:outline-none"
						>
							<Plus className="size-4" aria-hidden="true" />
							{t("add_event")}
						</Link>
					)}
				</div>

				{view === "calendar" ? (
					<div className="pt-8">
						<EventsCalendar
							entries={events.flatMap((event) => toCalendarEntries(event))}
							mode={mode}
							date={date}
							isAdmin={isAdmin}
						/>
					</div>
				) : (
					<EventsList events={events} />
				)}
			</div>
		</div>
	);
}

function SectionHeading({
	eyebrow,
	title,
	count,
}: {
	eyebrow: string;
	title: string;
	count?: string;
}) {
	return (
		<div className="flex flex-wrap items-end justify-between gap-2">
			<div>
				<p className="text-sm font-semibold tracking-[0.18em] text-brand-navy uppercase">
					{eyebrow}
				</p>
				<h2 className="mt-2 font-heading text-3xl uppercase md:text-4xl">
					{title}
				</h2>
			</div>
			{count && <p className="text-sm text-muted-foreground">{count}</p>}
		</div>
	);
}

async function EventsList({ events }: { events: Events }) {
	const t = await getTranslations("EventsPage");

	// Soonest first; the archive newest first, grouped by year.
	const upcoming = events
		.filter((event) => !isEventPast(event))
		.sort((a, b) => a.eventDate.getTime() - b.eventDate.getTime());
	const past = events
		.filter((event) => isEventPast(event))
		.sort((a, b) => b.eventDate.getTime() - a.eventDate.getTime());
	const pastByYear = Map.groupBy(past, (event) =>
		event.eventDate.getUTCFullYear(),
	);
	const [next, ...later] = upcoming;

	return (
		<>
			<section className="mt-12">
				<SectionHeading
					eyebrow={t("eyebrow_upcoming")}
					title={t("upcoming_events")}
					count={
						upcoming.length > 0
							? t("count", { count: upcoming.length })
							: undefined
					}
				/>
				{next ? (
					<div className="mt-8 space-y-6">
						<EventCard event={next} featured priority />
						{later.length > 0 && (
							<div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
								{later.map((event) => (
									<EventCard key={event.id} event={event} />
								))}
							</div>
						)}
					</div>
				) : (
					<div className="mt-8 flex flex-col items-start gap-4 rounded-3xl border border-dashed bg-slate-50 p-8 sm:flex-row sm:items-center">
						<div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-lime/30 text-brand-navy">
							<CalendarHeart className="size-6" aria-hidden="true" />
						</div>
						<div className="flex-1">
							<p className="font-bold">{t("no_upcoming")}</p>
							<p className="mt-1 text-sm text-muted-foreground">
								{t("no_upcoming_hint")}
							</p>
						</div>
						<SubscribeCalendarMenu />
					</div>
				)}
			</section>

			{past.length > 0 && (
				<section className="mt-20">
					<SectionHeading
						eyebrow={t("eyebrow_past")}
						title={t("past_events")}
						count={t("count", { count: past.length })}
					/>
					<div className="mt-8 space-y-12">
						{[...pastByYear].map(([year, yearEvents]) => (
							<div key={year}>
								<h3 className="flex items-center gap-4 font-heading text-2xl text-brand-ink/70">
									{year}
									<span className="h-px flex-1 bg-border" aria-hidden="true" />
								</h3>
								<div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
									{yearEvents.map((event) => (
										<EventCard key={event.id} event={event} />
									))}
								</div>
							</div>
						))}
					</div>
				</section>
			)}
		</>
	);
}
