import Image from "next/image";
import Link from "next/link";
import { useLocale } from "next-intl";
import { formatNewsDay } from "@/lib/news-date";
import { cn } from "@/lib/utils";
import type { NewsListItem } from "@/store/news";

type Props = {
	news: NewsListItem;
	sizes: string;
	className?: string;
	/** Shown to admins, who also see drafts and scheduled news. */
	badge?: string;
	/**
	 * `featured` is the wide card for the latest news. `row` is for long lists:
	 * a short row on phones, a normal card on wider screens.
	 */
	variant?: "card" | "featured" | "row";
};

export default function NewsCard({
	news,
	sizes,
	className,
	badge,
	variant = "card",
}: Props) {
	const locale = useLocale();
	const isFeatured = variant === "featured";
	const isRow = variant === "row";

	return (
		<Link
			href={`/news/${news.slug}`}
			className={cn(
				"group flex flex-col overflow-hidden rounded-3xl border bg-card shadow-sm transition-shadow hover:shadow-lg focus-visible:ring-4 focus-visible:ring-brand-navy/30 focus-visible:outline-none",
				isFeatured && "lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]",
				isRow && "max-sm:flex-row max-sm:rounded-2xl",
				className,
			)}
		>
			<div
				className={cn(
					"relative aspect-16/10 shrink-0 overflow-hidden bg-muted",
					isRow && "max-sm:aspect-auto max-sm:min-h-28 max-sm:w-28",
				)}
			>
				{news.coverUrl && (
					<Image
						src={news.coverUrl}
						alt=""
						fill
						priority={isFeatured}
						sizes={sizes}
						className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
					/>
				)}
			</div>
			<div
				className={cn(
					"flex min-w-0 flex-1 flex-col p-5",
					isFeatured && "lg:justify-center lg:p-8",
					isRow && "max-sm:justify-center max-sm:p-4",
				)}
			>
				<div className="flex flex-wrap items-center gap-2">
					<time
						dateTime={news.publishedAt.toISOString()}
						className="text-xs font-semibold tracking-[0.14em] text-brand-navy uppercase"
					>
						{formatNewsDay(news.publishedAt, locale)}
					</time>
					{badge && (
						<span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
							{badge}
						</span>
					)}
				</div>
				<h3
					className={cn(
						"mt-2 leading-snug font-bold text-balance break-words",
						isFeatured
							? "font-heading text-2xl uppercase md:text-3xl"
							: "line-clamp-3 text-lg",
						isRow && "max-sm:mt-1 max-sm:text-base",
					)}
				>
					{news.title}
				</h3>
				{news.preview && (
					<p
						className={cn(
							"mt-3 text-sm leading-relaxed text-muted-foreground",
							isFeatured ? "line-clamp-4 md:text-base" : "line-clamp-2",
							isRow && "max-sm:hidden",
						)}
					>
						{news.preview}
					</p>
				)}
			</div>
		</Link>
	);
}
