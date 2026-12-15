"use client";
import { motion, useScroll, useTransform } from "motion/react";
import type React from "react";
import { useEffect, useRef, useState } from "react";

interface TimelineEntry {
	title: string;
	content: React.ReactNode;
}

export const Timeline = ({ data }: { data: TimelineEntry[] }) => {
	const ref = useRef<HTMLDivElement>(null);
	const containerRef = useRef<HTMLDivElement>(null);
	const [height, setHeight] = useState(0);

	// Track the height as it changes (entries can expand), not just on mount,
	// or the line stops short of the last entry.
	useEffect(() => {
		const element = ref.current;
		if (!element) return;
		const observer = new ResizeObserver(([entry]) =>
			setHeight(entry.contentRect.height),
		);
		observer.observe(element);
		return () => observer.disconnect();
	}, []);

	const { scrollYProgress } = useScroll({
		target: containerRef,
		offset: ["start 10%", "end 50%"],
	});

	const heightTransform = useTransform(scrollYProgress, [0, 1], [0, height]);
	const opacityTransform = useTransform(scrollYProgress, [0, 0.1], [0, 1]);

	return (
		<div className="w-full md:px-10" ref={containerRef}>
			<div ref={ref} className="relative mx-auto max-w-6xl pb-20">
				{data.map((item) => (
					<div
						key={item.title}
						className="flex justify-start pt-10 md:gap-10 md:pt-24"
					>
						<div className="sticky top-32 z-40 flex max-w-xs flex-col items-center self-start md:w-full md:flex-row lg:max-w-sm">
							<div className="absolute left-3 flex size-10 items-center justify-center rounded-full bg-background">
								<div className="size-4 rounded-full bg-brand-lime ring-4 ring-brand-lime/25" />
							</div>
							<p className="hidden font-heading text-4xl text-brand-navy md:block md:pl-20 lg:text-5xl">
								{item.title}
							</p>
						</div>

						<div className="relative w-full pr-4 pl-20 md:pl-4">
							<p className="mb-4 block font-heading text-2xl text-brand-navy md:hidden">
								{item.title}
							</p>
							{item.content}
						</div>
					</div>
				))}
				<div
					style={{ height: `${height}px` }}
					className="absolute top-0 left-8 w-[2px] overflow-hidden bg-[linear-gradient(to_bottom,var(--tw-gradient-stops))] from-transparent from-0% via-neutral-200 to-transparent to-[99%] [mask-image:linear-gradient(to_bottom,transparent_0%,black_10%,black_90%,transparent_100%)] dark:via-neutral-700"
				>
					<motion.div
						style={{ height: heightTransform, opacity: opacityTransform }}
						className="absolute inset-x-0 top-0 w-[2px] rounded-full bg-linear-to-t from-brand-lime from-0% via-brand-sky via-10% to-transparent"
					/>
				</div>
			</div>
		</div>
	);
};
