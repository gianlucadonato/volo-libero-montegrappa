"use client";

import { Maximize2, X } from "lucide-react";
import Image from "next/image";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";

/** The cover in a page's dark hero: shown whole, as posters carry text, and opening full screen. */
export default function CoverLightbox({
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
