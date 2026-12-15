"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Copies `value` to the clipboard and confirms it for a moment. */
export default function CopyButton({
	value,
	label,
	copiedLabel,
	className,
}: {
	value: string;
	label: string;
	copiedLabel: string;
	className?: string;
}) {
	const [copied, setCopied] = useState(false);

	useEffect(() => {
		if (!copied) return;
		const timer = setTimeout(() => setCopied(false), 2000);
		return () => clearTimeout(timer);
	}, [copied]);

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(value);
			setCopied(true);
		} catch {
			// Clipboard refused (permissions, insecure context): the value is
			// still on screen to copy by hand.
		}
	};

	return (
		<button
			type="button"
			onClick={copy}
			className={cn(
				"inline-flex h-12 items-center justify-center gap-2 rounded-full border px-6 font-semibold transition-colors hover:border-brand-lime hover:bg-brand-lime hover:text-brand-ink focus-visible:ring-4 focus-visible:ring-brand-navy/30 focus-visible:outline-none",
				className,
			)}
		>
			{copied ? (
				<Check className="size-5" aria-hidden="true" />
			) : (
				<Copy className="size-5" aria-hidden="true" />
			)}
			<span aria-live="polite">{copied ? copiedLabel : label}</span>
		</button>
	);
}
