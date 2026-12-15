"use client";

import { useMemo } from "react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import {
	type ChartConfig,
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
} from "@/components/ui/chart";
import type { PacePoint } from "@/lib/admin-dashboard";

// This year in the club's navy, last year as dashed grey context: validated
// for colour-blind separation and contrast on white.
const CURRENT = "#1e3a8a";
const PREVIOUS = "#64748b";

/**
 * Members over the season, this year against last year on the same calendar.
 * The legend names both lines with their latest figures, so neither depends
 * on colour; `summary` is the same in words for screen readers.
 */
export function PaceChart({
	data,
	year,
	locale,
	currentLabel,
	previousLabel,
	summary,
}: {
	data: PacePoint[];
	year: number;
	locale: string;
	/** Legend text for this year, e.g. "2026 · 312". */
	currentLabel: string;
	/** Legend text for last year, e.g. "2025 · 308 on 15 December". */
	previousLabel: string;
	summary: string;
}) {
	const config = {
		current: { label: String(year), color: CURRENT },
		previous: { label: String(year - 1), color: PREVIOUS },
	} satisfies ChartConfig;

	const { ticks, month, day } = useMemo(() => {
		const month = new Intl.DateTimeFormat(locale, {
			month: "short",
			timeZone: "UTC",
		});
		const day = new Intl.DateTimeFormat(locale, {
			day: "numeric",
			month: "long",
			timeZone: "UTC",
		});
		// One tick per month, on the first point that falls in it.
		const ticks = data
			.filter(
				(p, i) =>
					i === 0 || p.date.slice(0, 7) !== data[i - 1].date.slice(0, 7),
			)
			.map((p) => p.date);
		return { ticks, month, day };
	}, [data, locale]);

	return (
		<div>
			<ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
				<li className="flex items-center gap-2">
					<span
						aria-hidden
						className="h-0.5 w-5 rounded-full"
						style={{ background: CURRENT }}
					/>
					<span className="font-medium">{currentLabel}</span>
				</li>
				<li className="flex items-center gap-2 text-muted-foreground">
					<span
						aria-hidden
						className="w-5 border-t-2 border-dashed"
						style={{ borderColor: PREVIOUS }}
					/>
					<span>{previousLabel}</span>
				</li>
			</ul>
			<p className="sr-only">{summary}</p>
			<ChartContainer
				config={config}
				className="aspect-auto h-64 w-full sm:h-72"
				aria-hidden
			>
				<LineChart
					data={data}
					margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
				>
					<CartesianGrid vertical={false} strokeDasharray="3 3" />
					<XAxis
						dataKey="date"
						ticks={ticks}
						tickLine={false}
						axisLine={false}
						tickMargin={8}
						minTickGap={12}
						tickFormatter={(value: string) =>
							month.format(new Date(`${value}T00:00:00Z`))
						}
					/>
					<YAxis
						width={36}
						tickLine={false}
						axisLine={false}
						allowDecimals={false}
					/>
					<ChartTooltip
						content={
							<ChartTooltipContent
								indicator="line"
								labelFormatter={(value) =>
									day.format(new Date(`${String(value)}T00:00:00Z`))
								}
							/>
						}
					/>
					<Line
						dataKey="previous"
						type="monotone"
						stroke="var(--color-previous)"
						strokeWidth={2}
						strokeDasharray="5 4"
						dot={false}
						isAnimationActive={false}
					/>
					<Line
						dataKey="current"
						type="monotone"
						stroke="var(--color-current)"
						strokeWidth={2}
						dot={false}
						connectNulls={false}
						isAnimationActive={false}
					/>
				</LineChart>
			</ChartContainer>
		</div>
	);
}
