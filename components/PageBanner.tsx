import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The dark photo banner that opens the content pages: the title (pass words
 * through `highlightOnDark` for the lime underline) and a line under it.
 * `compact` is for tool pages, where the data below should start sooner.
 * `imageClassName` can move the crop, e.g. `object-top`.
 * `children` go under the subtitle, for the page's main actions.
 */
export default function PageBanner({
	title,
	subtitle,
	image = "/bg-montegrappa.webp",
	imageClassName,
	compact = false,
	children,
}: {
	title: ReactNode;
	subtitle?: ReactNode;
	image?: string;
	imageClassName?: string;
	compact?: boolean;
	children?: ReactNode;
}) {
	return (
		<section className="relative isolate overflow-hidden bg-brand-ink text-white">
			<Image
				src={image}
				alt=""
				fill
				priority
				sizes="100vw"
				className={cn("-z-20 object-cover", imageClassName)}
			/>
			<div className="absolute inset-0 -z-10 bg-linear-to-r from-brand-ink/90 via-brand-ink/60 to-brand-ink/20" />
			<div
				className={cn(
					// Tool pages lay their data out in the wider `container`: line the
					// title up with it.
					compact
						? "container mb-0 py-10 md:py-14"
						: "mx-auto max-w-6xl px-4 py-20 md:py-28",
				)}
			>
				<h1
					className={cn(
						"font-heading uppercase",
						compact ? "text-3xl md:text-5xl" : "text-4xl md:text-6xl",
					)}
				>
					{title}
				</h1>
				{subtitle && (
					<p
						className={cn(
							"max-w-xl text-white/85",
							compact ? "mt-3 md:text-lg" : "mt-4 text-lg",
						)}
					>
						{subtitle}
					</p>
				)}
				{children && (
					<div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
						{children}
					</div>
				)}
			</div>
		</section>
	);
}
