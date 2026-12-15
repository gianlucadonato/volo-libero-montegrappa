"use client";

import type { ReactNode } from "react";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectSeparator,
	SelectTrigger,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const ANY = "__any__";

/**
 * A table filter shown as a chip: dashed and named after what it filters while
 * unset, solid and naming the chosen value once set ("Tesseramento: Rinnovi
 * 2026"), so the active filters read at a glance and wrap onto a new line
 * instead of squeezing each other.
 */
export function FilterSelect({
	label,
	icon,
	value,
	options,
	anyLabel,
	onChange,
}: {
	label: string;
	icon: ReactNode;
	value: string | undefined;
	options: { value: string; label: string }[];
	/** The entry that clears the filter. */
	anyLabel: string;
	onChange: (value: string | undefined) => void;
}) {
	const selected = options.find((option) => option.value === value);

	return (
		<Select
			value={selected ? selected.value : ANY}
			onValueChange={(next) => onChange(next === ANY ? undefined : next)}
		>
			<SelectTrigger
				aria-label={label}
				className={cn(
					"h-9! max-w-full rounded-full px-3",
					selected
						? "border-foreground/20 bg-muted font-medium"
						: "border-dashed text-muted-foreground",
				)}
			>
				{icon}
				<span className="truncate">
					{selected ? (
						<>
							<span className="text-muted-foreground">{label}:</span>{" "}
							{selected.label}
						</>
					) : (
						label
					)}
				</span>
			</SelectTrigger>
			<SelectContent position="popper" align="start">
				{options.map((option) => (
					<SelectItem key={option.value} value={option.value}>
						{option.label}
					</SelectItem>
				))}
				<SelectSeparator />
				<SelectItem value={ANY}>{anyLabel}</SelectItem>
			</SelectContent>
		</Select>
	);
}
