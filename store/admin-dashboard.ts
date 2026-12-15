import {
	AGE_GROUPS,
	type AgeGroup,
	ageGroup,
	ageOn,
	comparisonCutoff,
	countUpTo,
	DISCIPLINES,
	type Discipline,
	discipline,
	normaliseProvince,
	type PacePoint,
	paceSeries,
	shiftYears,
	topCounts,
	yearEnd,
} from "@/lib/admin-dashboard";
import { prisma } from "@/lib/prisma";
import type { PaymentMethod } from "@/prisma/generated/enums";

/** A figure for the year shown, beside the same figure a year earlier. */
export type Comparison = { value: number; previous: number | null };

export type PersonRow = {
	id: string;
	name: string;
	email: string;
};

export type AdminDashboard = {
	year: number;
	/** The day both years are compared up to (see `comparisonCutoff`). */
	cutoff: Date;
	/** Whether the year shown is still running, so "up to today" applies. */
	inProgress: boolean;
	members: Comparison;
	/** Income in cents. */
	income: Comparison;
	/** Members whose first membership ever is this year's; null for the
	 * earliest year on record, where everyone would count as new. */
	newMembers: Comparison | null;
	/** Last year's members who renewed for this year; null without last year. */
	renewal: { renewed: number; of: number } | null;
	pace: PacePoint[];
	paymentMethods: { method: PaymentMethod; count: number; amount: number }[];
	profile: {
		total: number;
		gender: { male: number; female: number };
		ages: { group: AgeGroup; count: number }[];
		agesMissing: number;
		provinces: { name: string; count: number }[];
		provincesOther: number;
		disciplines: { discipline: Discipline; count: number }[];
	};
	/** Last year's members who have not renewed for this year. */
	notRenewed: PersonRow[];
	/** This year's members whose medical certificate has expired, by today. */
	medical: {
		expired: (PersonRow & { validUntil: Date })[];
		missing: number;
	} | null;
	events: {
		id: string;
		title: string;
		date: Date;
		registered: number;
		places: number | null;
	}[];
	xc: XcSummary | null;
	news: {
		slug: string;
		title: string;
		publishedAt: Date;
		draft: boolean;
	}[];
};

export const XC_CATEGORIES = ["BASIC", "INTERMEDIATE", "ADVANCED"] as const;
export type XcCategory = (typeof XC_CATEGORIES)[number];

export type XcPilot = PersonRow & {
	enrolledAt: Date;
	validTracks: number;
	totalPoints: number;
	totalKm: number;
	/** One entry per level the pilot has scored in. */
	categories: {
		category: XcCategory;
		points: number;
		minPoints: number;
		completed: boolean;
	}[];
};

export type XcSummary = {
	title: string;
	enrolled: number;
	approved: number;
	rejected: number;
	pilotsWithFlights: number;
	/** Certificates earned, all levels together. */
	certificates: number;
	categories: { category: XcCategory; active: number; completed: number }[];
	/** Every enrolled pilot, most points first. */
	pilots: XcPilot[];
};

const personName = (u: { firstName: string; lastName: string }) =>
	`${u.firstName} ${u.lastName}`.replace(/\s+/g, " ").trim();

const byName = (a: PersonRow, b: PersonRow) =>
	a.name.localeCompare(b.name, "it", { sensitivity: "base" });

/**
 * Everything the admin dashboard shows for one membership year.
 *
 * A member is someone holding a membership for the year (not the `MEMBER`
 * role, which only says who is a member now). People often hold two rows
 * for one year (club and Flycard in 2025), so rows are reduced to one per
 * person, dated by the earliest payment behind them: membership rows were
 * bulk-imported, so their own `createdAt` says when the import ran, not when
 * the person joined.
 */
export async function getAdminDashboard(
	year: number,
	now = new Date(),
): Promise<AdminDashboard> {
	const previousYear = year - 1;
	const cutoff = comparisonCutoff(year, now);
	const previousCutoff = shiftYears(cutoff, -1);
	const today = new Date(
		Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
	);

	const [memberships, firstYears, payments, events, edition, news] =
		await Promise.all([
			prisma.userMembership.findMany({
				where: {
					year: { in: [year, previousYear] },
					user: { deletedAt: null },
				},
				select: {
					year: true,
					createdAt: true,
					payment: { select: { createdAt: true } },
					user: {
						select: {
							id: true,
							firstName: true,
							lastName: true,
							email: true,
							gender: true,
							birthDate: true,
							province: true,
							sport: true,
							medicalExamValidUntil: true,
						},
					},
				},
			}),
			prisma.userMembership.groupBy({
				by: ["userId"],
				_min: { year: true },
				where: { user: { deletedAt: null } },
			}),
			prisma.payment.findMany({
				where: { year: { in: [year, previousYear] } },
				select: {
					year: true,
					amount: true,
					createdAt: true,
					paymentMethod: true,
				},
			}),
			prisma.event.findMany({
				where: { eventDate: { gte: today } },
				orderBy: { eventDate: "asc" },
				take: 3,
				select: {
					id: true,
					title: true,
					eventDate: true,
					maxAvailability: true,
					_count: {
						select: { registrations: { where: { status: "REGISTERED" } } },
					},
				},
			}),
			prisma.xcEdition.findUnique({
				where: { id: year },
				select: { title: true },
			}),
			prisma.news.findMany({
				where: { deletedAt: null },
				orderBy: { publishedAt: "desc" },
				take: 3,
				select: { slug: true, title: true, publishedAt: true, draft: true },
			}),
		]);

	// One entry per person and year, dated by the earliest row behind it.
	type Member = (typeof memberships)[number]["user"] & { joinedAt: Date };
	const byYear = new Map<number, Map<string, Member>>([
		[year, new Map()],
		[previousYear, new Map()],
	]);
	for (const row of memberships) {
		const joinedAt = row.payment?.createdAt ?? row.createdAt;
		const people = byYear.get(row.year);
		const known = people?.get(row.user.id);
		if (!known || joinedAt < known.joinedAt) {
			people?.set(row.user.id, { ...row.user, joinedAt });
		}
	}
	const current = [...(byYear.get(year)?.values() ?? [])];
	const previous = [...(byYear.get(previousYear)?.values() ?? [])];
	const currentIds = new Set(current.map((m) => m.id));
	const hasPrevious = previous.length > 0;

	const firstYear = new Map(firstYears.map((r) => [r.userId, r._min.year]));
	// The earliest year on record has no history behind it, so everyone in it
	// looks new: new-member counts only mean something for the years after.
	const earliestYear = Math.min(
		...firstYears.map((r) => r._min.year ?? Number.POSITIVE_INFINITY),
	);
	const newThisYear = current.filter((m) => firstYear.get(m.id) === year);
	const newLastYear = previous.filter(
		(m) => firstYear.get(m.id) === previousYear,
	);

	const currentPayments = payments.filter((p) => p.year === year);
	const sumUpTo = (rows: typeof payments, until: Date) =>
		rows.reduce((sum, p) => (p.createdAt <= until ? sum + p.amount : sum), 0);

	const methods = new Map<PaymentMethod, { count: number; amount: number }>();
	for (const p of currentPayments) {
		const entry = methods.get(p.paymentMethod) ?? { count: 0, amount: 0 };
		entry.count++;
		entry.amount += p.amount;
		methods.set(p.paymentMethod, entry);
	}

	const ageCounts = new Map<AgeGroup, number>();
	let agesMissing = 0;
	for (const m of current) {
		if (!m.birthDate) {
			agesMissing++;
			continue;
		}
		const group = ageGroup(ageOn(m.birthDate, cutoff));
		ageCounts.set(group, (ageCounts.get(group) ?? 0) + 1);
	}
	const provinces = topCounts(
		current.map((m) => normaliseProvince(m.province) ?? "—"),
		6,
	);
	const disciplineCounts = new Map<Discipline, number>();
	for (const m of current) {
		const key = discipline(m.sport);
		disciplineCounts.set(key, (disciplineCounts.get(key) ?? 0) + 1);
	}

	// Medical certificates only matter for a year still running: for a past
	// year, "expired today" says nothing about that season.
	const showMedical = cutoff >= today;
	const medical = showMedical
		? {
				expired: current
					.filter(
						(m) => m.medicalExamValidUntil && m.medicalExamValidUntil < today,
					)
					.map((m) => ({
						id: m.id,
						name: personName(m),
						email: m.email,
						validUntil: m.medicalExamValidUntil as Date,
					}))
					.sort(byName),
				missing: current.filter((m) => !m.medicalExamValidUntil).length,
			}
		: null;

	const xc = edition ? await getXcSummary(year, edition.title) : null;

	return {
		year,
		cutoff,
		inProgress: now < yearEnd(year),
		members: {
			value: current.length,
			previous: hasPrevious
				? countUpTo(
						previous.map((m) => m.joinedAt),
						previousCutoff,
					)
				: null,
		},
		income: {
			value: currentPayments.reduce((sum, p) => sum + p.amount, 0),
			previous: hasPrevious
				? sumUpTo(
						payments.filter((p) => p.year === previousYear),
						previousCutoff,
					)
				: null,
		},
		newMembers:
			year > earliestYear
				? {
						value: newThisYear.length,
						previous:
							previousYear > earliestYear
								? countUpTo(
										newLastYear.map((m) => m.joinedAt),
										previousCutoff,
									)
								: null,
					}
				: null,
		renewal: hasPrevious
			? {
					renewed: previous.filter((m) => currentIds.has(m.id)).length,
					of: previous.length,
				}
			: null,
		// No data for last year: leave its line out rather than draw it at zero.
		pace: paceSeries(
			year,
			current.map((m) => m.joinedAt),
			previous.map((m) => m.joinedAt),
			now,
		).map((point) => (hasPrevious ? point : { ...point, previous: null })),
		paymentMethods: [...methods]
			.map(([method, v]) => ({ method, ...v }))
			.sort((a, b) => b.count - a.count),
		profile: {
			total: current.length,
			gender: {
				male: current.filter((m) => m.gender === "M").length,
				female: current.filter((m) => m.gender === "F").length,
			},
			ages: AGE_GROUPS.map((group) => ({
				group,
				count: ageCounts.get(group) ?? 0,
			})),
			agesMissing,
			provinces: provinces.items,
			provincesOther: provinces.other,
			disciplines: [...DISCIPLINES, "other" as const]
				.map((d) => ({ discipline: d, count: disciplineCounts.get(d) ?? 0 }))
				.filter((d) => d.count > 0),
		},
		notRenewed: previous
			.filter((m) => !currentIds.has(m.id))
			.map((m) => ({ id: m.id, name: personName(m), email: m.email }))
			.sort(byName),
		medical,
		events: events.map((e) => ({
			id: e.id,
			title: e.title,
			date: e.eventDate,
			registered: e._count.registrations,
			places: e.maxAvailability,
		})),
		xc,
		news,
	};
}

/**
 * The XC competition for one edition: totals, each level, and every enrolled
 * pilot with their progress. Points and km come from `xc_progress`, which the
 * track validator keeps per pilot and level.
 */
async function getXcSummary(
	editionId: number,
	title: string,
): Promise<XcSummary> {
	const [enrollments, progress, submissions] = await Promise.all([
		prisma.xcEnrollment.findMany({
			where: { editionId, user: { deletedAt: null } },
			select: {
				createdAt: true,
				user: {
					select: { id: true, firstName: true, lastName: true, email: true },
				},
			},
		}),
		prisma.xcProgress.findMany({
			where: { editionId },
			select: {
				userId: true,
				category: true,
				points: true,
				minPoints: true,
				totalDistanceKm: true,
				completedAt: true,
			},
		}),
		prisma.xcTrackSubmission.groupBy({
			by: ["userId", "status"],
			where: { editionId },
			_count: true,
		}),
	]);

	const validTracks = new Map<string, number>();
	let approved = 0;
	let rejected = 0;
	for (const row of submissions) {
		if (row.status === "APPROVED") {
			approved += row._count;
			validTracks.set(row.userId, row._count);
		} else if (row.status === "REJECTED") {
			rejected += row._count;
		}
	}

	const pilots: XcPilot[] = enrollments.map(({ user, createdAt }) => {
		const rows = progress
			.filter((p) => p.userId === user.id && p.points > 0)
			.sort(
				(a, b) =>
					XC_CATEGORIES.indexOf(a.category) - XC_CATEGORIES.indexOf(b.category),
			);
		return {
			id: user.id,
			name: personName(user),
			email: user.email,
			enrolledAt: createdAt,
			validTracks: validTracks.get(user.id) ?? 0,
			totalPoints: rows.reduce((sum, p) => sum + p.points, 0),
			totalKm: rows.reduce((sum, p) => sum + p.totalDistanceKm, 0),
			categories: rows.map((p) => ({
				category: p.category,
				points: p.points,
				minPoints: p.minPoints,
				completed: p.completedAt !== null,
			})),
		};
	});
	pilots.sort((a, b) => b.totalPoints - a.totalPoints || byName(a, b));

	const enrolledIds = new Set(pilots.map((p) => p.id));
	const scored = progress.filter(
		(p) => p.points > 0 && enrolledIds.has(p.userId),
	);

	return {
		title,
		enrolled: pilots.length,
		approved,
		rejected,
		pilotsWithFlights: pilots.filter((p) => p.validTracks > 0).length,
		certificates: scored.filter((p) => p.completedAt).length,
		categories: XC_CATEGORIES.map((category) => ({
			category,
			active: scored.filter((p) => p.category === category).length,
			completed: scored.filter((p) => p.category === category && p.completedAt)
				.length,
		})),
		pilots,
	};
}
