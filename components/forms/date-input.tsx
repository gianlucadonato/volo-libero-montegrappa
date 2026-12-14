"use client";

import type * as React from "react";
import { Input } from "@/components/extendui/input";
import { PROFILE_DATE_RANGES, type ProfileDateField } from "@/lib/italian-date";

type Props = Omit<
	React.ComponentProps<typeof Input>,
	"type" | "value" | "onChange" | "min" | "max"
> & {
	/** `dd/mm/yyyy`, or "" when empty: the format the form and API use. */
	value: string | undefined;
	onChange: (value: string) => void;
	/** Limits the picker to the plausible range of this profile date. */
	range?: ProfileDateField;
};

/** `dd/mm/yyyy` to `yyyy-mm-dd`, the value of a native date input. */
export function italianToIso(value: string | undefined) {
	const match = value?.match(/^(\d{2})\/(\d{2})\/(\d{4,})$/);
	return match ? `${match[3]}-${match[2]}-${match[1]}` : "";
}

/** `yyyy-mm-dd` to `dd/mm/yyyy`. */
export function isoToItalian(value: string) {
	const match = value.match(/^(\d{4,})-(\d{2})-(\d{2})$/);
	return match ? `${match[3]}/${match[2]}/${match[1]}` : "";
}

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/**
 * A native date input (day, month and year edited separately; the phone's
 * date picker on mobile) that reads and writes `dd/mm/yyyy`. It replaces a
 * text mask, which shifted the digits when one was retyped in the middle.
 *
 * The conversion is on the text, never through a `Date`: while the year is
 * typed the input holds "0001", "0019"... which a `Date` reads as 1901, 1919.
 * The value would then not round-trip, and React would reset the field.
 */
export function DateInput({ value, onChange, range, ...props }: Props) {
	const limits = range && PROFILE_DATE_RANGES[range];

	return (
		<Input
			{...props}
			type="date"
			value={italianToIso(value)}
			min={limits ? isoDay(limits.from) : undefined}
			max={limits ? isoDay(limits.to()) : undefined}
			// "" while the date is incomplete or cleared.
			onChange={(e) => onChange(isoToItalian(e.target.value))}
		/>
	);
}
