import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Trend = "up" | "down" | "same";

const TREND = {
	up: { icon: ArrowUpRight, className: "text-emerald-700" },
	down: { icon: ArrowDownRight, className: "text-red-700" },
	same: { icon: Minus, className: "text-muted-foreground" },
} as const;

/** One headline figure, with how it compares and a line of context. The
 * trend is told by an arrow and the signed text, never by colour alone. */
export function StatTile({
	label,
	value,
	comparison,
	trend,
	hint,
}: {
	label: string;
	value: string;
	comparison?: ReactNode;
	trend?: Trend;
	hint?: ReactNode;
}) {
	const Icon = trend ? TREND[trend].icon : null;
	return (
		<div className="flex min-w-0 flex-col rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
			<p className="text-sm font-medium text-muted-foreground">{label}</p>
			<p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">
				{value}
			</p>
			{comparison && (
				<p
					className={cn(
						"mt-2 flex items-start gap-1 text-xs font-medium sm:text-sm",
						trend ? TREND[trend].className : "text-muted-foreground",
					)}
				>
					{Icon && <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />}
					<span>{comparison}</span>
				</p>
			)}
			{hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
		</div>
	);
}
