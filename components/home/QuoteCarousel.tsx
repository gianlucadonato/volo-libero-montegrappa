"use client";

import { Pause, Play, Quote as QuoteIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const ADVANCE_MS = 9000;

type Quote = { key: string; text: string; author: string };

/**
 * Shows one quote at a time. It advances by itself, except while the visitor
 * hovers it or moves through it with the keyboard, after they pick a quote or
 * press pause, and never when they asked for reduced motion.
 */
export default function QuoteCarousel({ quotes }: { quotes: Quote[] }) {
	const t = useTranslations("Homepage.quotes");
	const [index, setIndex] = useState(0);
	const [motionAllowed, setMotionAllowed] = useState(false);
	const [paused, setPaused] = useState(false);
	const [held, setHeld] = useState(false);
	const advancing = motionAllowed && !paused && !held;

	useEffect(() => {
		const query = window.matchMedia("(prefers-reduced-motion: no-preference)");
		const update = () => setMotionAllowed(query.matches);
		update();
		query.addEventListener("change", update);
		return () => query.removeEventListener("change", update);
	}, []);

	// biome-ignore lint/correctness/useExhaustiveDependencies: a new quote restarts the wait
	useEffect(() => {
		if (!advancing) return;
		const timer = setTimeout(
			() => setIndex((current) => (current + 1) % quotes.length),
			ADVANCE_MS,
		);
		return () => clearTimeout(timer);
	}, [advancing, index, quotes.length]);

	const pick = (next: number) => {
		setIndex(next);
		setPaused(true);
	};

	const togglePaused = () => {
		setPaused(!paused);
		// The pointer or focus is still here: without this, play would do nothing.
		if (paused) setHeld(false);
	};

	return (
		<div
			className="text-center"
			// Mouse only: a tap would "enter" and never leave.
			onPointerEnter={(event) => {
				if (event.pointerType === "mouse") setHeld(true);
			}}
			onPointerLeave={() => setHeld(false)}
			onFocus={(event) => {
				if (event.target.matches(":focus-visible")) setHeld(true);
			}}
			onBlur={(event) => {
				if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false);
			}}
		>
			<QuoteIcon
				className="mx-auto size-10 fill-brand-lime text-brand-lime"
				aria-hidden="true"
			/>

			{/* All quotes share one grid cell, so the height never jumps. */}
			<div
				className="mt-8 grid items-center"
				aria-live={advancing ? "off" : "polite"}
			>
				{quotes.map(({ key, text, author }, i) => (
					<figure
						key={key}
						className={cn(
							"col-start-1 row-start-1 motion-safe:transition-[opacity,visibility] motion-safe:duration-700",
							i === index ? "visible opacity-100" : "invisible opacity-0",
						)}
					>
						<blockquote className="text-xl leading-relaxed font-medium text-balance md:text-3xl md:leading-snug">
							<p>{text}</p>
						</blockquote>
						<figcaption className="mt-6 text-sm font-semibold tracking-[0.18em] text-brand-lime uppercase">
							{author}
						</figcaption>
					</figure>
				))}
			</div>

			<div className="mt-10 flex items-center justify-center gap-1">
				{quotes.map(({ key }, i) => (
					<button
						key={key}
						type="button"
						onClick={() => pick(i)}
						aria-label={t("show", { number: i + 1, total: quotes.length })}
						aria-current={i === index}
						className="group flex h-11 w-9 items-center justify-center rounded-full focus-visible:ring-4 focus-visible:ring-white/40 focus-visible:outline-none"
					>
						<span
							className={cn(
								"h-2 rounded-full transition-all",
								i === index
									? "w-6 bg-brand-lime"
									: "w-2 bg-white/60 group-hover:bg-white",
							)}
						/>
					</button>
				))}
				{motionAllowed && (
					<button
						type="button"
						onClick={togglePaused}
						aria-label={paused ? t("play") : t("pause")}
						className="ml-2 flex size-11 items-center justify-center rounded-full border border-white/30 bg-brand-ink/40 transition-colors hover:bg-brand-ink/70 focus-visible:ring-4 focus-visible:ring-white/40 focus-visible:outline-none"
					>
						{paused ? (
							<Play className="size-4" aria-hidden="true" />
						) : (
							<Pause className="size-4" aria-hidden="true" />
						)}
					</button>
				)}
			</div>
		</div>
	);
}
