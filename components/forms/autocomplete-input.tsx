"use client";

import { Loader2, MapPin } from "lucide-react";
import type * as React from "react";
import { useEffect, useId, useRef, useState } from "react";
import { Input } from "@/components/extendui/input";
import { cn } from "@/lib/utils";

export type AutocompleteSuggestion = {
	id: string;
	label: string;
	description: string;
};

/** The shape of our autocomplete endpoints' responses, from the typed client. */
export type AutocompleteSearch<S> = (
	q: string,
	signal: AbortSignal,
) => Promise<{ data?: { suggestions: S[] }; response: Response }>;

const MIN_CHARS = 3;
const DEBOUNCE_MS = 300;

export type AutocompleteInputProps<S extends AutocompleteSuggestion> = Omit<
	React.ComponentProps<typeof Input>,
	"onChange" | "value" | "onSelect"
> & {
	value: string;
	onChange: (value: string) => void;
	/** Called after a suggestion is picked; `onChange` already got its label. */
	onSelect: (suggestion: S) => void;
	search: AutocompleteSearch<S>;
	/** The accessible name of the suggestion list. */
	listLabel: string;
};

/**
 * A text field with suggestions (OpenStreetMap, through our API) as the user
 * types. The text stays freely editable, and if the service is unavailable it
 * quietly behaves as a plain input.
 */
export function AutocompleteInput<S extends AutocompleteSuggestion>({
	value,
	onChange,
	onSelect,
	search,
	listLabel,
	onBlur,
	onKeyDown,
	...inputProps
}: AutocompleteInputProps<S>) {
	const listId = useId();
	const [suggestions, setSuggestions] = useState<S[]>([]);
	const [open, setOpen] = useState(false);
	const [active, setActive] = useState(-1);
	const [loading, setLoading] = useState(false);
	// What the user typed, as opposed to a value set by picking or by the form.
	const [query, setQuery] = useState<string | null>(null);
	const unavailable = useRef(false);

	useEffect(() => {
		const input = query?.trim() ?? "";
		if (unavailable.current || input.length < MIN_CHARS) {
			setSuggestions([]);
			setLoading(false);
			return;
		}
		const controller = new AbortController();
		const timer = setTimeout(async () => {
			setLoading(true);
			try {
				const { data, response } = await search(input, controller.signal);
				if (!data) {
					// The geocoder is down: stop asking for this visit.
					if (response.status >= 500) unavailable.current = true;
					setSuggestions([]);
					return;
				}
				setSuggestions(data.suggestions);
				setActive(-1);
				setOpen(true);
			} catch {
				// Aborted by the next keystroke, or offline.
			} finally {
				if (!controller.signal.aborted) setLoading(false);
			}
		}, DEBOUNCE_MS);
		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	}, [query, search]);

	function select(suggestion: S) {
		setOpen(false);
		setSuggestions([]);
		setQuery(null);
		onChange(suggestion.label);
		onSelect(suggestion);
	}

	function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
		onKeyDown?.(e);
		if (!open || suggestions.length === 0) return;
		if (e.key === "ArrowDown") {
			e.preventDefault();
			setActive((i) => (i + 1) % suggestions.length);
		} else if (e.key === "ArrowUp") {
			e.preventDefault();
			setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
		} else if (e.key === "Enter" && active >= 0) {
			// Picks the suggestion instead of submitting the form.
			e.preventDefault();
			select(suggestions[active]);
		} else if (e.key === "Escape") {
			e.preventDefault();
			setOpen(false);
		}
	}

	const expanded = open && suggestions.length > 0;

	return (
		<div className="relative">
			<Input
				{...inputProps}
				type="text"
				value={value}
				autoComplete="off"
				role="combobox"
				aria-autocomplete="list"
				aria-expanded={expanded}
				aria-controls={listId}
				aria-activedescendant={
					expanded && active >= 0 ? `${listId}-${active}` : undefined
				}
				onChange={(e) => {
					onChange(e.target.value);
					setQuery(e.target.value);
				}}
				onFocus={() => suggestions.length > 0 && setOpen(true)}
				onBlur={(e) => {
					setOpen(false);
					onBlur?.(e);
				}}
				onKeyDown={handleKeyDown}
			>
				<Input.Group>
					<Input.RightIcon>
						{loading ? <Loader2 className="animate-spin" /> : <MapPin />}
					</Input.RightIcon>
				</Input.Group>
			</Input>
			{expanded && (
				<div className="absolute z-50 mt-1 w-full overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md">
					<div id={listId} role="listbox" aria-label={listLabel}>
						{suggestions.map((s, i) => (
							// Focus stays on the input, which handles the keyboard and points
							// at the active option with aria-activedescendant.
							// biome-ignore lint/a11y/useFocusableInteractive: see above
							<div
								key={s.id}
								id={`${listId}-${i}`}
								role="option"
								aria-selected={i === active}
								className={cn(
									"flex cursor-pointer items-start gap-2 px-3 py-2 text-sm",
									i === active && "bg-accent text-accent-foreground",
								)}
								// mousedown, not click: the input's blur would close the list first.
								onMouseDown={(e) => {
									e.preventDefault();
									select(s);
								}}
								onMouseEnter={() => setActive(i)}
							>
								<MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
								<span>
									<span className="font-medium">{s.label}</span>
									{s.description && (
										<span className="block text-muted-foreground text-xs">
											{s.description}
										</span>
									)}
								</span>
							</div>
						))}
					</div>
					{/* OpenStreetMap's licence (ODbL) requires attribution. */}
					<div className="border-t px-3 py-1 text-right text-[10px] text-muted-foreground">
						© OpenStreetMap
					</div>
				</div>
			)}
		</div>
	);
}
