import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A dashboard card: a title, an optional line under it, an optional action
 * on the right, and the content. */
export function Panel({
	title,
	description,
	action,
	children,
	className,
}: {
	title: ReactNode;
	description?: ReactNode;
	action?: ReactNode;
	children: ReactNode;
	className?: string;
}) {
	return (
		<section
			className={cn(
				"flex min-w-0 flex-col rounded-2xl border bg-card p-5 shadow-sm sm:p-6",
				className,
			)}
		>
			<div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
				<div className="min-w-0">
					<h3 className="font-semibold">{title}</h3>
					{description && (
						<p className="mt-1 text-sm text-muted-foreground">{description}</p>
					)}
				</div>
				{action}
			</div>
			<div className="mt-5 flex min-h-0 flex-1 flex-col">{children}</div>
		</section>
	);
}

/** A titled group of panels. */
export function DashboardSection({
	title,
	children,
}: {
	title: ReactNode;
	children: ReactNode;
}) {
	return (
		<section className="space-y-4">
			<h2 className="font-heading text-xl uppercase">{title}</h2>
			{children}
		</section>
	);
}
