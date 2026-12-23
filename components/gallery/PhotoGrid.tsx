"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import VideoBadge from "@/components/gallery/VideoBadge";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { AlbumPhoto } from "@/store/gallery";

/** How far a finger must travel sideways to change photo. */
const SWIPE_PX = 50;

/** Height of a player's own controls, where a finger seeks instead. */
const VIDEO_CONTROLS_PX = 90;

const controlClass =
	"flex size-11 items-center justify-center rounded-full bg-brand-ink/60 text-white transition-colors hover:bg-brand-ink focus-visible:ring-4 focus-visible:ring-white/60 focus-visible:outline-none";

/** An album's photos and videos as a grid of thumbnails, opening in a full-screen viewer. */
export default function PhotoGrid({
	title,
	photos,
}: {
	title: string;
	photos: AlbumPhoto[];
}) {
	const t = useTranslations("GalleryPage");
	const [open, setOpen] = useState(false);
	const [index, setIndex] = useState(0);
	// A video starts by itself only when it is the one the visitor clicked.
	const [autoPlay, setAutoPlay] = useState(false);
	const gridRef = useRef<HTMLUListElement>(null);
	const touchStart = useRef<{ x: number; y: number } | null>(null);

	const total = photos.length;
	const step = (by: number) => {
		setAutoPlay(false);
		setIndex((current) => (current + by + total) % total);
	};
	const altFor = (i: number) =>
		photos[i].caption ||
		t(photos[i].videoUrl ? "video_alt" : "photo_alt", { title, number: i + 1 });

	// The current photo with its neighbours, so the next one is already loaded.
	const loaded = new Set([
		index,
		(index + 1) % total,
		(index - 1 + total) % total,
	]);

	return (
		<>
			<ul
				ref={gridRef}
				className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4"
			>
				{photos.map((photo, i) => (
					<li key={photo.id}>
						<button
							type="button"
							aria-label={t(photo.videoUrl ? "open_video" : "open_photo", {
								number: i + 1,
								total,
							})}
							onClick={() => {
								setIndex(i);
								setAutoPlay(true);
								setOpen(true);
							}}
							className="group relative block aspect-square w-full cursor-zoom-in overflow-hidden rounded-xl bg-muted focus-visible:ring-4 focus-visible:ring-brand-navy/40 focus-visible:outline-none"
						>
							<Image
								src={photo.thumbUrl}
								alt={altFor(i)}
								fill
								unoptimized
								className="object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"
							/>
							{photo.videoUrl && <VideoBadge duration={photo.videoDuration} />}
						</button>
					</li>
				))}
			</ul>

			<Dialog open={open} onOpenChange={setOpen}>
				{/* z-200: above the site header, which is z-100. */}
				<DialogContent
					aria-describedby={undefined}
					showCloseButton={false}
					className="inset-0 z-200 block h-dvh w-full max-w-none translate-x-0 translate-y-0 overflow-hidden rounded-none bg-brand-ink p-0 text-white ring-0 sm:max-w-none"
					onKeyDown={(event) => {
						// On a focused player the arrows move through the video.
						if (event.target instanceof HTMLVideoElement) return;
						if (event.key === "ArrowRight") step(1);
						if (event.key === "ArrowLeft") step(-1);
					}}
					onTouchStart={(event) => {
						// Two fingers are a zoom, not a swipe.
						const touch = event.touches[0];
						const isSeeking =
							event.target instanceof HTMLVideoElement &&
							touch.clientY >
								event.target.getBoundingClientRect().bottom - VIDEO_CONTROLS_PX;
						touchStart.current =
							event.touches.length === 1 && !isSeeking
								? { x: touch.clientX, y: touch.clientY }
								: null;
					}}
					onTouchEnd={(event) => {
						const start = touchStart.current;
						touchStart.current = null;
						if (!start) return;
						const touch = event.changedTouches[0];
						const dx = touch.clientX - start.x;
						const dy = touch.clientY - start.y;
						if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy)) return;
						step(dx < 0 ? 1 : -1);
					}}
					onOpenAutoFocus={(event) => {
						// Not on the player, which would take the arrow keys.
						event.preventDefault();
						(event.currentTarget as HTMLElement).focus();
					}}
					onCloseAutoFocus={(event) => {
						// Back to the photo last seen, not the one first opened.
						event.preventDefault();
						gridRef.current?.querySelectorAll("button")[index]?.focus();
					}}
				>
					<DialogTitle className="sr-only">{title}</DialogTitle>

					{photos.map(
						(photo, i) =>
							loaded.has(i) &&
							(photo.videoUrl && i === index ? (
								// Removed as soon as the visitor moves on, which also stops
								// its sound and its download.
								// biome-ignore lint/a11y/useMediaCaption: members' clips have no captions
								<video
									key={photo.id}
									src={photo.videoUrl}
									poster={photo.url}
									aria-label={altFor(i)}
									controls
									playsInline
									autoPlay={autoPlay}
									preload="metadata"
									className="absolute inset-x-0 top-0 h-[calc(100%-6rem)] w-full object-contain focus-visible:outline-none"
								/>
							) : (
								<Image
									key={photo.id}
									src={photo.url}
									alt={altFor(i)}
									width={photo.width}
									height={photo.height}
									unoptimized
									loading="eager"
									draggable={false}
									className={cn(
										"absolute inset-0 size-full object-contain",
										// Where the player will be, so nothing jumps.
										photo.videoUrl && "h-[calc(100%-6rem)]",
										i !== index && "invisible",
									)}
								/>
							)),
					)}

					<div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-brand-ink/90 to-transparent px-4 pt-12 pb-5 text-center">
						{photos[index]?.caption && (
							<p className="mb-1 text-base">{photos[index].caption}</p>
						)}
						<p
							className="text-sm text-white/85 tabular-nums"
							aria-live="polite"
						>
							{t("counter", { number: index + 1, total })}
						</p>
					</div>

					{total > 1 && (
						<>
							<button
								type="button"
								onClick={() => step(-1)}
								aria-label={t("previous")}
								className={cn(
									controlClass,
									"absolute top-1/2 left-3 -translate-y-1/2 md:left-6",
								)}
							>
								<ChevronLeft className="size-6" aria-hidden="true" />
							</button>
							<button
								type="button"
								onClick={() => step(1)}
								aria-label={t("next")}
								className={cn(
									controlClass,
									"absolute top-1/2 right-3 -translate-y-1/2 md:right-6",
								)}
							>
								<ChevronRight className="size-6" aria-hidden="true" />
							</button>
						</>
					)}
					<DialogClose
						aria-label={t("close")}
						className={cn(
							controlClass,
							"absolute top-3 right-3 md:top-6 md:right-6",
						)}
					>
						<X className="size-5" aria-hidden="true" />
					</DialogClose>
				</DialogContent>
			</Dialog>
		</>
	);
}
