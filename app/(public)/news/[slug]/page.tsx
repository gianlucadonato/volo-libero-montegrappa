import { ArrowLeft, ArrowRight, Pencil } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import CoverLightbox from "@/components/CoverLightbox";
import DeleteNewsButton from "@/components/news/DeleteNewsButton";
import NewsCard from "@/components/news/NewsCard";
import { ogImage } from "@/config/og-images";
import { constructMetadata, siteConfig } from "@/config/site";
import { formatNewsDay } from "@/lib/news-date";
import { getSessionUser } from "@/lib/session";
import { cn } from "@/lib/utils";
import {
	getNewsBySlug,
	getPublishedNewsBySlug,
	listPublishedNews,
} from "@/store/news";

const MORE_NEWS = 3;

const heroButtonClass =
	"inline-flex h-11 items-center gap-2 rounded-full border border-white/30 bg-transparent px-4 text-sm font-semibold text-white transition-colors hover:bg-white/10 hover:text-white";

type Params = Promise<{ slug: string }>;

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Params }) {
	const { slug } = await params;
	const entry = await getPublishedNewsBySlug(slug);
	if (!entry) return constructMetadata({ title: `News - ${siteConfig.name}` });
	return constructMetadata({
		title: `${entry.title} - ${siteConfig.name}`,
		description: entry.excerpt || undefined,
		image: entry.coverUrl || ogImage("news"),
		path: `/news/${entry.slug}`,
		type: "article",
	});
}

export default async function NewsDetailPage({ params }: { params: Params }) {
	const { slug } = await params;
	const t = await getTranslations("NewsPage");
	const locale = await getLocale();
	const user = await getSessionUser();
	const isAdmin = user?.role === "ADMIN";

	// Admins can open drafts and scheduled news to preview them.
	const entry = isAdmin
		? await getNewsBySlug(slug)
		: await getPublishedNewsBySlug(slug);
	if (!entry) notFound();

	const isHidden = entry.draft || entry.publishedAt > new Date();

	const moreNews = (await listPublishedNews(MORE_NEWS + 1))
		.filter((item) => item.id !== entry.id)
		.slice(0, MORE_NEWS);

	return (
		<>
			<article>
				{/* Hero: the cover whole (posters carry text), over a heavily blurred copy of itself. */}
				<header className="relative isolate overflow-hidden bg-brand-ink text-white">
					{entry.coverUrl && (
						<Image
							src={entry.coverUrl}
							alt=""
							fill
							sizes="100vw"
							className="-z-20 scale-125 object-cover blur-3xl saturate-150"
						/>
					)}
					<div className="absolute inset-0 -z-10 bg-brand-ink/70" />

					<div className="mx-auto max-w-6xl px-4 py-8 md:py-12">
						<div className="flex flex-wrap items-center justify-between gap-3">
							<Link
								href="/news"
								className="inline-flex h-11 items-center gap-2 text-sm font-semibold text-white/80 transition-colors hover:text-white"
							>
								<ArrowLeft className="size-4" aria-hidden="true" />
								{t("back_to_news")}
							</Link>
							{isAdmin && (
								<div className="flex gap-2">
									<Link
										href={`/news/${entry.slug}/edit`}
										className={heroButtonClass}
									>
										<Pencil className="size-4" aria-hidden="true" />
										{t("edit_news")}
									</Link>
									<DeleteNewsButton id={entry.id} className={heroButtonClass} />
								</div>
							)}
						</div>

						{isAdmin && isHidden && (
							<p className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
								{entry.draft ? t("draft_notice") : t("scheduled_notice")}
							</p>
						)}

						<div
							className={cn(
								"mt-8 grid items-center gap-8 lg:gap-12",
								entry.coverUrl &&
									"lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]",
							)}
						>
							<div className="min-w-0">
								<time
									dateTime={entry.publishedAt.toISOString()}
									className="text-sm font-semibold tracking-[0.18em] text-brand-lime uppercase"
								>
									{formatNewsDay(entry.publishedAt, locale)}
								</time>
								<h1 className="mt-3 font-heading text-3xl leading-tight text-balance break-words uppercase md:text-5xl">
									{entry.title}
								</h1>
								{entry.excerpt && (
									<p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/85">
										{entry.excerpt}
									</p>
								)}
							</div>
							{entry.coverUrl && (
								<CoverLightbox
									src={entry.coverUrl}
									title={entry.title}
									label={t("view_cover")}
									closeLabel={t("close_cover")}
								/>
							)}
						</div>
					</div>
				</header>

				<div
					className="rich-text mx-auto prose prose-slate max-w-3xl px-4 py-10 break-words md:prose-lg md:py-14 prose-headings:font-heading prose-headings:text-brand-ink prose-a:text-brand-navy prose-a:underline-offset-4 prose-blockquote:border-brand-lime prose-img:rounded-2xl"
					// biome-ignore lint/security/noDangerouslySetInnerHtml: contentHtml is sanitised with an allowlist in renderNewsHtml when the news is saved.
					dangerouslySetInnerHTML={{ __html: entry.contentHtml }}
				/>
			</article>

			{moreNews.length > 0 && (
				<section className="border-t bg-slate-50">
					<div className="mx-auto max-w-6xl px-4 py-14 md:py-20">
						<div className="flex items-end justify-between gap-4">
							<h2 className="font-heading text-2xl uppercase md:text-3xl">
								{t("more_news")}
							</h2>
							<Link
								href="/news"
								className="inline-flex shrink-0 items-center gap-1 rounded-sm font-semibold text-brand-navy underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-brand-navy focus-visible:ring-offset-4 focus-visible:outline-none"
							>
								{t("view_all")}
								<ArrowRight className="size-4" aria-hidden="true" />
							</Link>
						</div>
						<div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
							{moreNews.map((item, i) => (
								<NewsCard
									key={item.id}
									news={item}
									variant="row"
									sizes="(max-width: 640px) 112px, (max-width: 1024px) 50vw, 360px"
									// Two columns on tablets: a third card would sit alone.
									className={cn(i === 2 && "sm:max-lg:hidden")}
								/>
							))}
						</div>
					</div>
				</section>
			)}
		</>
	);
}
