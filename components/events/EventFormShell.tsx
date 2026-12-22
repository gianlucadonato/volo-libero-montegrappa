import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** The frame of the create and edit event pages: back link and heading. */
export default function EventFormShell({
	backHref,
	backLabel,
	eyebrow,
	title,
	description,
	children,
}: {
	backHref: string;
	backLabel: string;
	eyebrow: string;
	title: string;
	description: string;
	children: ReactNode;
}) {
	return (
		<div className="bg-slate-50">
			<div className="mx-auto max-w-3xl px-4 pt-8 pb-12 md:pt-12">
				<Link
					href={backHref}
					className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
				>
					<ArrowLeft className="size-4" aria-hidden="true" />
					{backLabel}
				</Link>
				<p className="mt-8 text-sm font-semibold tracking-[0.18em] text-brand-navy uppercase">
					{eyebrow}
				</p>
				<h1 className="mt-2 font-heading text-3xl uppercase md:text-4xl">
					{title}
				</h1>
				<p className="mt-2 text-muted-foreground">{description}</p>
				<div className="mt-8">{children}</div>
			</div>
		</div>
	);
}
