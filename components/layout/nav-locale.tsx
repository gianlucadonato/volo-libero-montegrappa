"use client";

import "react-flagpack/dist/style.css";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import Flag from "react-flagpack";
import { SidebarGroup, SidebarGroupLabel } from "@/components/ui/sidebar";
import { useCloseMenu } from "@/hooks/use-close-menu";
import { type Locale, localeFlags, locales } from "@/i18n/config";
import { setUserLocale } from "@/i18n/locale";

/** Language picker for the sidebar, next to the rest of the menu. */
export function NavLocale() {
	const t = useTranslations("LocaleSwitcher");
	const currentLocale = useLocale();
	const closeMenu = useCloseMenu();
	const [isPending, startTransition] = useTransition();

	function onSelect(locale: Locale) {
		closeMenu();
		startTransition(() => {
			setUserLocale(locale);
		});
	}

	return (
		<SidebarGroup>
			<SidebarGroupLabel>{t("label")}</SidebarGroupLabel>
			<div className="flex gap-2 px-2">
				{locales.map((locale) => (
					<button
						key={locale}
						type="button"
						aria-pressed={locale === currentLocale}
						disabled={isPending}
						onClick={() => onSelect(locale)}
						className="flex h-11 items-center gap-2 rounded-full border border-white/20 px-3 text-sm font-semibold uppercase transition-colors hover:bg-white/10 focus-visible:ring-4 focus-visible:ring-white/50 focus-visible:outline-none disabled:opacity-50 aria-pressed:border-brand-lime aria-pressed:bg-white/10 lg:h-9"
					>
						<Flag code={localeFlags[locale]} size="s" hasBorder={false} />
						<span aria-hidden="true">{locale}</span>
						<span className="sr-only normal-case">{t(locale)}</span>
					</button>
				))}
			</div>
		</SidebarGroup>
	);
}
