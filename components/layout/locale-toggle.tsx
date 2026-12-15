"use client";

import "react-flagpack/dist/style.css";
import { Check, ChevronDown } from "lucide-react";
import * as React from "react";
import Flag from "react-flagpack";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { type Locale, localeFlags } from "@/i18n/config";
import { setUserLocale } from "@/i18n/locale";

type Props = {
	defaultValue: string;
	items: Array<{ value: string; label: string }>;
	/** Accessible name of the trigger and heading of the menu. */
	label: string;
};

/** The current language's flag; a click lists the others. */
export function LocaleToggle({ defaultValue, items, label }: Props) {
	const [isPending, startTransition] = React.useTransition();
	const current = items.find((item) => item.value === defaultValue);

	function onSelect(value: string) {
		const locale = value as Locale;
		startTransition(() => {
			setUserLocale(locale);
		});
	}

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					variant="ghost"
					disabled={isPending}
					aria-label={current ? `${label}: ${current.label}` : label}
					className="h-10 gap-1 rounded-full px-2.5"
				>
					<Flag
						code={localeFlags[defaultValue as Locale]}
						size="l"
						hasBorder={false}
						hasBorderRadius
						className="h-4.5 w-6 overflow-hidden rounded-[3px] shadow-[0_0_0_1px_rgb(0_0_0/0.08)]"
					/>
					<ChevronDown className="size-4 text-muted-foreground" aria-hidden />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="z-200 min-w-44 p-1">
				<DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
					{label}
				</DropdownMenuLabel>
				<DropdownMenuSeparator />
				{items.map((item) => (
					<DropdownMenuItem
						key={item.value}
						onClick={() => onSelect(item.value)}
						className="gap-3 py-2"
					>
						<Flag
							code={localeFlags[item.value as Locale]}
							size="m"
							hasBorder={false}
							className="h-3.5 w-5 overflow-hidden rounded-[2px]"
						/>
						<span>{item.label}</span>
						{item.value === defaultValue && (
							<Check className="ml-auto size-4 text-brand-green" />
						)}
					</DropdownMenuItem>
				))}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
