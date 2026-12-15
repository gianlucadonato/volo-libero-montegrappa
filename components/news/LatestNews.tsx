import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { highlight } from "@/components/Highlight";
import NewsCard from "@/components/news/NewsCard";
import { cn } from "@/lib/utils";
import { listPublishedNews } from "@/store/news";

const MAX_ITEMS = 4;
const MOBILE_VISIBLE = 3;

export default async function LatestNews() {
	const t = await getTranslations("Homepage.latest_news");
	const news = await listPublishedNews(MAX_ITEMS);

	if (news.length === 0) return null;

	return (
		<section className="mx-auto max-w-6xl px-4 py-20 md:py-28">
			<div className="mb-12 flex items-end justify-between gap-4">
				<div>
					<p className="text-sm font-semibold tracking-[0.18em] text-brand-navy uppercase">
						{t("eyebrow")}
					</p>
					<h2 className="mt-3 font-heading text-3xl uppercase md:text-4xl">
						{t.rich("title", { hl: highlight })}
					</h2>
				</div>
				<Link
					href="/news"
					className="inline-flex shrink-0 items-center gap-1 rounded-sm font-semibold text-brand-navy underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-brand-navy focus-visible:ring-offset-4 focus-visible:outline-none"
				>
					{t("view_all")}
					<ArrowRight className="h-4 w-4" />
				</Link>
			</div>

			<div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
				{news.map((item, index) => (
					<NewsCard
						key={item.id}
						news={item}
						headingLevel="h3"
						sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 20vw"
						// Show the first 3 on every screen; reveal the 4th only on lg+.
						className={cn(index >= MOBILE_VISIBLE && "hidden lg:flex")}
					/>
				))}
			</div>
		</section>
	);
}
