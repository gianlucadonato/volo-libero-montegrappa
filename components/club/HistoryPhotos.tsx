"use client";

import Image from "next/image";
import {
	Dialog,
	DialogContent,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";

export type HistoryPhoto = {
	src: string;
	alt: string;
	width: number;
	height: number;
};

/** A period's photos as thumbnails, each opening whole in a dialog. */
export default function HistoryPhotos({ photos }: { photos: HistoryPhoto[] }) {
	return (
		<ul className="mt-6 grid max-w-md grid-cols-3 gap-3">
			{photos.map((photo) => (
				<li key={photo.src}>
					<Dialog>
						<DialogTrigger asChild>
							<button
								type="button"
								className="group relative block aspect-square w-full cursor-zoom-in overflow-hidden rounded-xl bg-muted focus-visible:ring-4 focus-visible:ring-brand-navy/40 focus-visible:outline-none"
							>
								<Image
									src={photo.src}
									alt={photo.alt}
									fill
									sizes="(max-width: 640px) 33vw, 144px"
									className="object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"
								/>
							</button>
						</DialogTrigger>
						<DialogContent
							aria-describedby={undefined}
							className="w-fit max-w-[calc(100%-2rem)] gap-3 sm:max-w-[min(64rem,calc(100%-2rem))]"
						>
							<DialogTitle className="pr-10 leading-snug">
								{photo.alt}
							</DialogTitle>
							<Image
								src={photo.src}
								alt=""
								width={photo.width}
								height={photo.height}
								sizes="(max-width: 1024px) 100vw, 1024px"
								className="mx-auto h-auto max-h-[78dvh] w-auto max-w-full rounded-lg"
							/>
						</DialogContent>
					</Dialog>
				</li>
			))}
		</ul>
	);
}
