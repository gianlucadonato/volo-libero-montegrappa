export type MeterRow = {
	key: string;
	label: string;
	value: number;
	/** Text after the value, such as a share or an amount. */
	extra?: string;
};

/**
 * Named rows, each with its figure and a bar on a shared scale. The figures
 * are printed, so the bars only help the eye compare: one colour, hidden from
 * screen readers.
 */
export function MeterList({
	rows,
	max,
}: {
	rows: MeterRow[];
	/** The value a full bar stands for (the total, for shares). */
	max: number;
}) {
	return (
		<ul className="space-y-3">
			{rows.map((row) => {
				const width = max > 0 ? (row.value / max) * 100 : 0;
				return (
					<li key={row.key}>
						<div className="flex items-baseline justify-between gap-3 text-sm">
							<span className="min-w-0 truncate">{row.label}</span>
							<span className="shrink-0 text-muted-foreground tabular-nums">
								<span className="font-semibold text-foreground">
									{row.value}
								</span>
								{row.extra && <> · {row.extra}</>}
							</span>
						</div>
						<div className="mt-1.5 h-2 rounded-full bg-slate-100" aria-hidden>
							{row.value > 0 && (
								<div
									className="h-2 rounded-full bg-brand-navy"
									style={{ width: `${Math.max(width, 1.5)}%` }}
								/>
							)}
						</div>
					</li>
				);
			})}
		</ul>
	);
}
