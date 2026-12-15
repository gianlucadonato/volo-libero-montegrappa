"use client";

import "react-flagpack/dist/style.css";
import { useState, useTransition } from "react";
import Flag from "react-flagpack";
import { defaultLocale, type Locale, localeFlags } from "@/i18n/config";
import { setUserLocale } from "@/i18n/locale";
import type { LanguageBannerText } from "@/lib/locale-banner";

/** Offers a visitor the site in their browser's language. Either button
 * stores a choice, so the banner never comes back. */
export function LanguageBanner({
	locale,
	text,
}: {
	locale: Locale;
	text: LanguageBannerText;
}) {
	const [hidden, setHidden] = useState(false);
	const [isPending, startTransition] = useTransition();

	if (hidden) return null;

	function choose(choice: Locale) {
		setHidden(true);
		startTransition(() => setUserLocale(choice));
	}

	return (
		<section
			lang={locale}
			aria-label={text.message}
			className="bg-brand-ink text-white"
		>
			<div className="container mb-0 flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="flex items-center gap-3 text-sm sm:text-base">
					<Flag
						code={localeFlags[locale]}
						size="m"
						hasBorder={false}
						className="h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px]"
					/>
					<span>{text.message}</span>
				</div>
				<div className="flex shrink-0 flex-wrap items-center gap-2">
					<button
						type="button"
						disabled={isPending}
						onClick={() => choose(locale)}
						className="h-9 whitespace-nowrap rounded-full bg-brand-lime px-4 text-sm font-semibold text-brand-ink transition-colors hover:bg-[#a3c21a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-ink"
					>
						{text.switch}
					</button>
					<button
						type="button"
						disabled={isPending}
						onClick={() => choose(defaultLocale)}
						className="h-9 whitespace-nowrap rounded-full px-4 text-sm font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
					>
						{text.stay}
					</button>
				</div>
			</div>
		</section>
	);
}
