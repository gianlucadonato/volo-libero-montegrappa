"use client";

import { Pause, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

// The videos are heavy and decorative: load them only on wide screens, and
// never when the visitor asked for reduced motion. Everyone else sees the photo.
const VIDEO_QUERY =
	"(min-width: 1280px) and (prefers-reduced-motion: no-preference)";

/**
 * A muted looping video filling its section, with a pause button. The section
 * must be `relative isolate` and hold a photo at `-z-20` under it, which is
 * what shows until the video plays, or instead of it. Loaded only once the
 * section is near the screen.
 */
export default function BackgroundVideo({ src }: { src: string }) {
	const t = useTranslations("BackgroundVideo");
	const markerRef = useRef<HTMLDivElement>(null);
	const videoRef = useRef<HTMLVideoElement>(null);
	const [allowed, setAllowed] = useState(false);
	const [near, setNear] = useState(false);
	const [paused, setPaused] = useState(false);

	useEffect(() => {
		const query = window.matchMedia(VIDEO_QUERY);
		const update = () => setAllowed(query.matches);
		update();
		query.addEventListener("change", update);
		return () => query.removeEventListener("change", update);
	}, []);

	useEffect(() => {
		const marker = markerRef.current;
		if (!marker) return;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (!entry.isIntersecting) return;
				setNear(true);
				observer.disconnect();
			},
			{ rootMargin: "300px" },
		);
		observer.observe(marker);
		return () => observer.disconnect();
	}, []);

	const toggleVideo = () => {
		const video = videoRef.current;
		if (!video) return;
		if (video.paused) {
			void video.play();
			setPaused(false);
		} else {
			video.pause();
			setPaused(true);
		}
	};

	return (
		<>
			<div
				ref={markerRef}
				className="pointer-events-none absolute inset-0 -z-20"
				aria-hidden="true"
			/>
			{allowed && near && (
				<>
					<video
						ref={videoRef}
						className="absolute inset-0 -z-20 size-full object-cover"
						autoPlay
						muted
						loop
						playsInline
					>
						<source src={src} type="video/mp4" />
					</video>
					<button
						type="button"
						onClick={toggleVideo}
						aria-label={paused ? t("play") : t("pause")}
						className="absolute right-4 bottom-4 flex size-11 items-center justify-center rounded-full border border-white/30 bg-brand-ink/40 text-white backdrop-blur-sm transition-colors hover:bg-brand-ink/70 focus-visible:ring-4 focus-visible:ring-white/40 focus-visible:outline-none md:right-8 md:bottom-8"
					>
						{paused ? (
							<Play className="size-4" aria-hidden="true" />
						) : (
							<Pause className="size-4" aria-hidden="true" />
						)}
					</button>
				</>
			)}
		</>
	);
}
