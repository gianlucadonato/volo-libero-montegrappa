"use client";

import { ChevronDown } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Long text shown as a preview that fades out, with a button to read the rest.
 * The full text stays in the page, so search engines and screen readers get
 * all of it.
 */
export default function ExpandableText({
	children,
	moreLabel,
	lessLabel,
}: {
	children: ReactNode;
	moreLabel: string;
	lessLabel: string;
}) {
	const [open, setOpen] = useState(false);
	const id = useId();

	return (
		<div>
			<div
				id={id}
				className={cn("relative", !open && "max-h-64 overflow-hidden")}
			>
				{children}
				{!open && (
					<div
						className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-background to-transparent"
						aria-hidden="true"
					/>
				)}
			</div>
			<button
				type="button"
				aria-expanded={open}
				aria-controls={id}
				onClick={() => setOpen((value) => !value)}
				className="mt-4 inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-bold text-brand-navy uppercase italic transition-colors hover:border-brand-lime hover:bg-brand-lime hover:text-brand-ink focus-visible:ring-4 focus-visible:ring-brand-navy/30 focus-visible:outline-none"
			>
				{open ? lessLabel : moreLabel}
				<ChevronDown
					className={cn(
						"size-4 transition-transform duration-200",
						open && "rotate-180",
					)}
					aria-hidden="true"
				/>
			</button>
		</div>
	);
}
