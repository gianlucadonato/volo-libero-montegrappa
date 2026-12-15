export type Locale = (typeof locales)[number];

export const locales = ["it", "en", "de"] as const;
export const defaultLocale: Locale = "it";

/** Cookie holding the language the visitor picked. Its absence means they
 * never picked one, which is when the language banner may show. */
export const localeCookie = "NEXT_LOCALE";

/** Flag shown next to each language: react-flagpack loads it from
 * public/flags/{size}/{code}.svg, so every code needs its SVGs there. */
export const localeFlags: Record<Locale, string> = {
	it: "IT",
	en: "EN",
	de: "DE",
};
