import { Plus } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { highlightOnDark } from "@/components/Highlight";
import NewsCard from "@/components/news/NewsCard";
import PageBanner from "@/components/PageBanner";
import { constructMetadata, siteConfig } from "@/config/site";
import { newsYear } from "@/lib/news-date";
import { getSessionUser } from "@/lib/session";
import {
	listAllNews,
	listPublishedNews,
	type NewsListItem,
} from "@/store/news";

export const metadata = constructMetadata({
	title: `News - ${siteConfig.name}`,
	description: "News e aggiornamenti dal Volo Libero Montegrappa",
});

export const dynamic = "force-dynamic";

const gridClass =
	"grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3";
const cardSizes = "(max-width: 640px) 112px, (max-width: 1024px) 50vw, 360px";

export default async function NewsPage() {
	const t = await getTranslations("NewsPage");
	const user = await getSessionUser();
	const isAdmin = user?.role === "ADMIN";
	const news = isAdmin ? await listAllNews() : await listPublishedNews();

	// Only admins get drafts and scheduled news: kept apart from what is public.
	const now = new Date();
	const isHidden = (item: NewsListItem) => item.draft || item.publishedAt > now;
	const hidden = news.filter(isHidden);
	const [latest, ...older] = news.filter((item) => !isHidden(item));
	const byYear = Map.groupBy(older, (item) => newsYear(item.publishedAt));

	return (
		<div>
			<PageBanner
				title={highlightOnDark(t("header_title"))}
				subtitle={t("header_description")}
				image="/banners/news.webp"
			/>

			<div className="mx-auto max-w-6xl px-4 pt-12 pb-20">
				{isAdmin && (
					<div className="mb-10 flex justify-end">
						<Link
							href="/news/new"
							className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-navy px-5 text-sm font-bold text-white transition-colors hover:bg-brand-ink focus-visible:ring-4 focus-visible:ring-brand-navy/40 focus-visible:outline-none"
						>
							<Plus className="size-4" aria-hidden="true" />
							{t("add_news")}
						</Link>
					</div>
				)}

				{hidden.length > 0 && (
					<section className="mb-16">
						<SectionHeading title={t("unpublished")} />
						<div className={`mt-8 ${gridClass}`}>
							{hidden.map((item) => (
								<NewsCard
									key={item.id}
									news={item}
									variant="row"
									badge={item.draft ? t("draft") : t("scheduled")}
									sizes={cardSizes}
								/>
							))}
						</div>
					</section>
				)}

				{latest ? (
					<section>
						<SectionHeading eyebrow={t("eyebrow_latest")} title={t("latest")} />
						<div className="mt-8">
							<NewsCard
								news={latest}
								variant="featured"
								sizes="(max-width: 1024px) 100vw, 640px"
							/>
						</div>
					</section>
				) : (
					<p className="py-20 text-center text-lg text-muted-foreground">
						{t("no_news")}
					</p>
				)}

				{older.length > 0 && (
					<section className="mt-20">
						<SectionHeading
							eyebrow={t("eyebrow_archive")}
							title={t("archive")}
							count={t("count", { count: older.length + 1 })}
						/>
						<nav
							aria-label={t("jump_to_year")}
							className="mt-6 flex flex-wrap gap-2"
						>
							{[...byYear.keys()].map((year) => (
								<a
									key={year}
									href={`#year-${year}`}
									className="inline-flex h-11 items-center rounded-full border px-4 text-sm font-semibold tabular-nums transition-colors hover:border-brand-lime hover:bg-brand-lime hover:text-brand-ink focus-visible:ring-4 focus-visible:ring-brand-navy/30 focus-visible:outline-none"
								>
									{year}
								</a>
							))}
						</nav>
						<div className="mt-10 space-y-12">
							{[...byYear].map(([year, items]) => (
								// The margin clears the fixed site header.
								<div key={year} id={`year-${year}`} className="scroll-mt-24">
									<h3 className="flex items-center gap-4 font-heading text-2xl text-brand-ink/70">
										{year}
										<span
											className="h-px flex-1 bg-border"
											aria-hidden="true"
										/>
									</h3>
									<div className={`mt-6 ${gridClass}`}>
										{items.map((item) => (
											<NewsCard
												key={item.id}
												news={item}
												variant="row"
												sizes={cardSizes}
											/>
										))}
									</div>
								</div>
							))}
						</div>
					</section>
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
	eyebrow?: string;
	title: string;
	count?: string;
}) {
	return (
		<div className="flex flex-wrap items-end justify-between gap-2">
			<div>
				{eyebrow && (
					<p className="mb-2 text-sm font-semibold tracking-[0.18em] text-brand-navy uppercase">
						{eyebrow}
					</p>
				)}
				<h2 className="font-heading text-3xl uppercase md:text-4xl">{title}</h2>
			</div>
			{count && <p className="text-sm text-muted-foreground">{count}</p>}
		</div>
	);
}
