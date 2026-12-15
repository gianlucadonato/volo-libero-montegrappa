import { ArrowRight, Check, Plus } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { z } from "zod";
import getAdminYears from "@/actions/getAdminYears";
import CopyButton from "@/components/CopyButton";
import { DashboardHeader } from "@/components/dashboard/header";
import { MeterList } from "@/components/dashboard/meter-list";
import { PaceChart } from "@/components/dashboard/pace-chart";
import { DashboardSection, Panel } from "@/components/dashboard/panel";
import { PeopleList } from "@/components/dashboard/people-list";
import { StatTile, type Trend } from "@/components/dashboard/stat-tile";
import { YearSelect } from "@/components/dashboard/year-select";
import { constructMetadata, siteConfig } from "@/config/site";
import { shiftYears } from "@/lib/admin-dashboard";
import { membershipYearOnSale } from "@/lib/membership-sale";
import { getSessionUser } from "@/lib/session";
import { type Comparison, getAdminDashboard } from "@/store/admin-dashboard";

export const metadata = constructMetadata({
	title: `Admin - ${siteConfig.name}`,
	description: "Admin page for only admin management.",
});

const YearSchema = z.coerce.number().int();

const LINK_CLASS =
	"inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors hover:border-brand-navy hover:text-brand-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-navy";

const trendOf = (delta: number): Trend =>
	delta > 0 ? "up" : delta < 0 ? "down" : "same";

export default async function AdminPage({
	searchParams,
}: {
	searchParams: Promise<{ year?: string }>;
}) {
	const t = await getTranslations("AdminPage");
	const format = await getFormatter();
	const locale = await getLocale();
	const user = await getSessionUser();
	if (user?.role !== "ADMIN") redirect("/login");

	const years = await getAdminYears();
	// A missing, malformed or unknown year falls back to the year on sale
	// rather than failing: a dashboard reached from a stale link should still
	// show something true.
	const requested = YearSchema.safeParse((await searchParams).year);
	const year =
		requested.success && years.includes(requested.data)
			? requested.data
			: membershipYearOnSale();
	const previousYear = year - 1;

	const data = await getAdminDashboard(year);
	const now = new Date();

	const longDate = (date: Date) =>
		format.dateTime(date, { day: "numeric", month: "long", year: "numeric" });
	const shortDate = (date: Date) =>
		format.dateTime(date, { day: "numeric", month: "short", year: "numeric" });
	const euros = (cents: number, signed = false) =>
		format.number(cents / 100, {
			style: "currency",
			currency: "EUR",
			maximumFractionDigits: 0,
			signDisplay: signed ? "exceptZero" : "auto",
		});
	const percent = (value: number) =>
		format.number(value, { style: "percent", maximumFractionDigits: 0 });

	const previousCutoff = shiftYears(data.cutoff, -1);
	/** "+4 compared with 15 December 2025", or with the whole year once it ended. */
	const compare = (
		comparison: Comparison,
		show: (delta: number) => string = (delta) =>
			format.number(delta, { signDisplay: "exceptZero" }),
	) => {
		if (comparison.previous === null) {
			return {
				text: t("kpi.no_previous", { year: previousYear }),
				trend: undefined,
			};
		}
		const delta = comparison.value - comparison.previous;
		const date = longDate(previousCutoff);
		const text = data.inProgress
			? delta === 0
				? t("kpi.same", { date })
				: t("kpi.vs_date", { delta: show(delta), date })
			: delta === 0
				? t("kpi.same_year", { year: previousYear })
				: t("kpi.vs_year", { delta: show(delta), year: previousYear });
		return { text, trend: trendOf(delta) };
	};

	const members = compare(data.members);
	const income = compare(data.income, (delta) => euros(delta, true));
	// Without a year before last year, last year's new members can't be told
	// apart: say nothing rather than "no data".
	const newMembers =
		data.newMembers?.previous == null ? null : compare(data.newMembers);

	const previousAtCutoff = data.members.previous;
	const profile = data.profile;
	const share = (count: number) =>
		profile.total > 0 ? percent(count / profile.total) : "";
	const paymentsTotal = data.paymentMethods.reduce((s, p) => s + p.count, 0);

	return (
		<div className="container mt-10 space-y-10">
			<DashboardHeader
				heading={t("header_title")}
				text={t("header_description")}
			>
				<YearSelect year={year} years={years} />
			</DashboardHeader>

			{/* Headline figures */}
			<section
				aria-label={t("season", { year })}
				className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
			>
				<StatTile
					label={t("kpi.members")}
					value={format.number(data.members.value)}
					comparison={members.text}
					trend={members.trend}
				/>
				<StatTile
					label={t("kpi.income")}
					value={euros(data.income.value)}
					comparison={income.text}
					trend={income.trend}
				/>
				<StatTile
					label={t("kpi.new_members")}
					value={data.newMembers ? format.number(data.newMembers.value) : "—"}
					comparison={newMembers?.text}
					trend={newMembers?.trend}
					hint={data.newMembers ? t("kpi.new_hint") : t("kpi.first_year")}
				/>
				<StatTile
					label={t("kpi.renewal")}
					value={
						data.renewal && data.renewal.of > 0
							? percent(data.renewal.renewed / data.renewal.of)
							: "—"
					}
					hint={
						data.renewal
							? t("kpi.renewal_hint", {
									renewed: data.renewal.renewed,
									of: data.renewal.of,
									previous: previousYear,
								})
							: t("kpi.no_previous", { year: previousYear })
					}
				/>
			</section>

			<div className="grid gap-4 lg:grid-cols-3">
				<Panel
					className="lg:col-span-2"
					title={t("pace.title")}
					description={t("pace.description")}
				>
					<PaceChart
						data={data.pace}
						year={year}
						locale={locale}
						currentLabel={`${year} · ${format.number(data.members.value)}`}
						previousLabel={
							previousAtCutoff === null
								? `${previousYear} · —`
								: data.inProgress
									? `${previousYear} · ${format.number(previousAtCutoff)} ${t("pace.at_date", { date: longDate(previousCutoff) })}`
									: `${previousYear} · ${format.number(previousAtCutoff)}`
						}
						summary={t("pace.summary", {
							year,
							current: data.members.value,
							previous: previousYear,
							previousCount: previousAtCutoff ?? 0,
						})}
					/>
				</Panel>
				<Panel
					title={t("payments.title")}
					description={t("payments.description", { year })}
					action={
						<Link href={`/admin/payments?year=${year}`} className={LINK_CLASS}>
							{t("payments.view_all")}
						</Link>
					}
				>
					{data.paymentMethods.length === 0 ? (
						<p className="text-sm text-muted-foreground">
							{t("payments.empty", { year })}
						</p>
					) : (
						<MeterList
							max={paymentsTotal}
							rows={data.paymentMethods.map((p) => ({
								key: p.method,
								label: t(`payments.${p.method}`),
								value: p.count,
								extra: `${percent(p.count / paymentsTotal)} · ${euros(p.amount)}`,
							}))}
						/>
					)}
				</Panel>
			</div>

			<DashboardSection title={t("profile.title")}>
				{profile.total === 0 ? (
					<p className="text-sm text-muted-foreground">
						{t("profile.empty", { year })}
					</p>
				) : (
					<div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
						<Panel title={t("profile.gender")}>
							<MeterList
								max={profile.total}
								rows={[
									{
										key: "male",
										label: t("profile.male"),
										value: profile.gender.male,
										extra: share(profile.gender.male),
									},
									{
										key: "female",
										label: t("profile.female"),
										value: profile.gender.female,
										extra: share(profile.gender.female),
									},
								]}
							/>
						</Panel>
						<Panel
							title={t("profile.ages")}
							description={
								profile.agesMissing > 0
									? t("profile.ages_missing", { count: profile.agesMissing })
									: undefined
							}
						>
							<MeterList
								max={Math.max(...profile.ages.map((a) => a.count))}
								rows={profile.ages.map((a) => ({
									key: a.group,
									label: t(`profile.age_groups.${a.group}`),
									value: a.count,
									extra: share(a.count),
								}))}
							/>
						</Panel>
						<Panel title={t("profile.provinces")}>
							<MeterList
								max={Math.max(
									...profile.provinces.map((p) => p.count),
									profile.provincesOther,
								)}
								rows={[
									...profile.provinces.map((p) => ({
										key: p.name,
										label: p.name === "—" ? t("profile.unknown") : p.name,
										value: p.count,
										extra: share(p.count),
									})),
									...(profile.provincesOther > 0
										? [
												{
													key: "other",
													label: t("profile.other"),
													value: profile.provincesOther,
													extra: share(profile.provincesOther),
												},
											]
										: []),
								]}
							/>
						</Panel>
						<Panel title={t("profile.discipline")}>
							<MeterList
								max={profile.total}
								rows={profile.disciplines.map((d) => ({
									key: d.discipline,
									label: t(`profile.disciplines.${d.discipline}`),
									value: d.count,
									extra: share(d.count),
								}))}
							/>
						</Panel>
					</div>
				)}
			</DashboardSection>

			{(data.renewal || data.medical) && (
				<DashboardSection title={t("attention.title")}>
					<div className="grid gap-4 lg:grid-cols-2">
						{data.renewal && (
							<Panel
								title={`${t("attention.not_renewed")} · ${data.notRenewed.length}`}
								description={t("attention.not_renewed_description", {
									previous: previousYear,
									year,
								})}
								action={
									data.notRenewed.length > 0 && (
										<CopyButton
											value={data.notRenewed.map((p) => p.email).join(", ")}
											label={t("attention.copy_emails")}
											copiedLabel={t("attention.copied")}
											className="h-9 px-4 text-sm"
										/>
									)
								}
							>
								<PeopleList
									empty={t("attention.all_renewed")}
									people={data.notRenewed.map((p) => ({
										id: p.id,
										name: p.name,
										detail: p.email,
									}))}
								/>
							</Panel>
						)}
						{data.medical && (
							<Panel
								title={`${t("attention.medical")} · ${data.medical.expired.length}`}
								description={t("attention.medical_description", { year })}
								action={
									data.medical.expired.length > 0 && (
										<CopyButton
											value={data.medical.expired
												.map((p) => p.email)
												.join(", ")}
											label={t("attention.copy_emails")}
											copiedLabel={t("attention.copied")}
											className="h-9 px-4 text-sm"
										/>
									)
								}
							>
								<PeopleList
									empty={t("attention.no_expired")}
									people={data.medical.expired.map((p) => ({
										id: p.id,
										name: p.name,
										detail: t("attention.expired_on", {
											date: shortDate(p.validUntil),
										}),
									}))}
								/>
								{data.medical.missing > 0 && (
									<p className="mt-4 border-t pt-3 text-sm text-muted-foreground">
										{t("attention.medical_missing", {
											count: data.medical.missing,
										})}
									</p>
								)}
							</Panel>
						)}
					</div>
				</DashboardSection>
			)}

			<DashboardSection title={data.xc?.title ?? t("xc.title")}>
				{data.xc ? (
					<div className="grid gap-4 lg:grid-cols-3">
						<div className="flex flex-col gap-4">
							<Panel
								title={t("xc.overview")}
								action={
									<Link href="/xc" className={LINK_CLASS}>
										{t("xc.open")}
										<ArrowRight className="size-4" aria-hidden />
									</Link>
								}
							>
								<dl className="grid grid-cols-2 gap-3">
									{(
										[
											["enrolled", format.number(data.xc.enrolled)],
											["pilots", format.number(data.xc.pilotsWithFlights)],
											["certificates", format.number(data.xc.certificates)],
											["approved", format.number(data.xc.approved)],
											["rejected", format.number(data.xc.rejected)],
											[
												"km",
												format.number(
													data.xc.pilots.reduce((sum, p) => sum + p.totalKm, 0),
													{ maximumFractionDigits: 0 },
												),
											],
										] as const
									).map(([key, value]) => (
										<div key={key} className="rounded-xl bg-slate-50 p-3">
											<dt className="text-xs text-muted-foreground">
												{t(`xc.${key}`)}
											</dt>
											<dd className="mt-1 text-2xl font-semibold tabular-nums">
												{value}
											</dd>
										</div>
									))}
								</dl>
							</Panel>
							<Panel
								title={t("xc.levels")}
								description={t("xc.levels_description")}
							>
								<MeterList
									max={data.xc.enrolled}
									rows={data.xc.categories.map((c) => ({
										key: c.category,
										label: t(`xc.level.${c.category}`),
										value: c.active,
										extra: t("xc.level_detail", { completed: c.completed }),
									}))}
								/>
							</Panel>
						</div>

						<Panel
							className="lg:col-span-2"
							title={`${t("xc.pilots_title")} · ${data.xc.pilots.length}`}
							description={t("xc.pilots_description")}
							action={
								data.xc.pilots.length > 0 && (
									<CopyButton
										value={data.xc.pilots.map((p) => p.email).join(", ")}
										label={t("attention.copy_emails")}
										copiedLabel={t("attention.copied")}
										className="h-9 px-4 text-sm"
									/>
								)
							}
						>
							{data.xc.pilots.length === 0 ? (
								<p className="text-sm text-muted-foreground">
									{t("xc.none_enrolled")}
								</p>
							) : (
								<ul className="-mx-2 max-h-[34rem] divide-y overflow-y-auto">
									{data.xc.pilots.map((pilot) => (
										<li
											key={pilot.id}
											className="flex flex-col gap-2 px-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
										>
											<div className="min-w-0">
												<Link
													href={`/xc/users/${pilot.id}`}
													className="font-medium hover:underline"
												>
													{pilot.name}
												</Link>
												<p className="text-sm text-muted-foreground">
													{t("xc.tracks", { count: pilot.validTracks })}
													{pilot.totalKm > 0 &&
														` · ${format.number(pilot.totalKm, { maximumFractionDigits: 0 })} km`}
													{` · ${t("xc.enrolled_on", { date: shortDate(pilot.enrolledAt) })}`}
												</p>
											</div>
											{pilot.categories.length === 0 ? (
												<span className="shrink-0 text-sm text-muted-foreground">
													{t("xc.no_points")}
												</span>
											) : (
												<ul className="flex shrink-0 flex-wrap gap-1.5">
													{pilot.categories.map((c) => (
														<li
															key={c.category}
															className={
																c.completed
																	? "inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-900"
																	: "inline-flex items-center gap-1 rounded-full border bg-slate-50 px-2.5 py-1 text-xs font-medium"
															}
														>
															{c.completed && (
																<Check className="size-3.5" aria-hidden />
															)}
															{t(`xc.level.${c.category}`)}
															<span className="tabular-nums text-muted-foreground">
																{t("xc.points", {
																	points: c.points,
																	min: c.minPoints,
																})}
															</span>
															{c.completed && (
																<span className="sr-only">
																	{t("xc.earned")}
																</span>
															)}
														</li>
													))}
												</ul>
											)}
										</li>
									))}
								</ul>
							)}
						</Panel>
					</div>
				) : (
					<p className="text-sm text-muted-foreground">
						{t("xc.no_xc", { year })}
					</p>
				)}
			</DashboardSection>

			<DashboardSection title={t("activity.title")}>
				<div className="grid gap-4 lg:grid-cols-2">
					<Panel
						title={t("activity.events")}
						action={
							<Link href="/events/new" className={LINK_CLASS}>
								<Plus className="size-4" aria-hidden />
								{t("activity.new_event")}
							</Link>
						}
					>
						{data.events.length === 0 ? (
							<p className="text-sm text-muted-foreground">
								{t("activity.no_events")}
							</p>
						) : (
							<ul className="space-y-4">
								{data.events.map((event) => (
									<li key={event.id} className="flex gap-3">
										<div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl bg-brand-ink text-white">
											<span className="text-lg leading-none font-semibold">
												{format.dateTime(event.date, {
													day: "numeric",
													timeZone: "UTC",
												})}
											</span>
											<span className="text-[0.65rem] uppercase">
												{format.dateTime(event.date, {
													month: "short",
													timeZone: "UTC",
												})}
											</span>
										</div>
										<div className="min-w-0 flex-1">
											<Link
												href={`/events/${event.id}`}
												className="line-clamp-2 font-medium hover:underline"
											>
												{event.title}
											</Link>
											<p className="mt-0.5 text-sm text-muted-foreground">
												{event.places
													? t("activity.places", {
															registered: event.registered,
															places: event.places,
														})
													: t("activity.registered", {
															count: event.registered,
														})}
											</p>
											{event.places ? (
												<div
													className="mt-1.5 h-1.5 rounded-full bg-slate-100"
													aria-hidden
												>
													<div
														className="h-1.5 rounded-full bg-brand-navy"
														style={{
															width: `${Math.min(100, (event.registered / event.places) * 100)}%`,
														}}
													/>
												</div>
											) : null}
										</div>
									</li>
								))}
							</ul>
						)}
					</Panel>

					<Panel
						title={t("activity.news")}
						action={
							<Link href="/news/new" className={LINK_CLASS}>
								<Plus className="size-4" aria-hidden />
								{t("activity.new_news")}
							</Link>
						}
					>
						{data.news.length === 0 ? (
							<p className="text-sm text-muted-foreground">
								{t("activity.no_news")}
							</p>
						) : (
							<ul className="divide-y">
								{data.news.map((item) => (
									<li key={item.slug} className="py-2.5 first:pt-0 last:pb-0">
										<Link
											href={`/news/${item.slug}`}
											className="line-clamp-2 font-medium hover:underline"
										>
											{item.title}
										</Link>
										<p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
											{shortDate(item.publishedAt)}
											{item.draft ? (
												<span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
													{t("activity.draft")}
												</span>
											) : item.publishedAt > now ? (
												<span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-medium text-sky-900">
													{t("activity.scheduled")}
												</span>
											) : null}
										</p>
									</li>
								))}
							</ul>
						)}
					</Panel>
				</div>
			</DashboardSection>
		</div>
	);
}
