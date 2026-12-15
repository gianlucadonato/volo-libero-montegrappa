import { defaultLocale, type Locale, locales } from "@/i18n/config";

/**
 * Languages the browser asks for, most wanted first, as lower-case primary
 * subtags ("de-CH;q=0.8" → "de"). Ties keep the header's order.
 */
export function preferredLanguages(acceptLanguage: string | null): string[] {
	if (!acceptLanguage) return [];
	return acceptLanguage
		.split(",")
		.map((part, index) => {
			const [tag, ...params] = part.trim().split(";");
			const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
			const weight = q ? Number.parseFloat(q.slice(2)) : 1;
			return {
				language: tag.trim().split("-")[0].toLowerCase(),
				weight: Number.isNaN(weight) ? 0 : weight,
				index,
			};
		})
		.filter(
			({ language, weight }) => language && language !== "*" && weight > 0,
		)
		.sort((a, b) => b.weight - a.weight || a.index - b.index)
		.map(({ language }) => language);
}

/**
 * The language to offer a visitor who has not picked one yet, or null when
 * the default (Italian) suits them. The browser's languages say what the
 * person reads, which their country does not: the first one the site has
 * wins, and a visitor whose languages are all unsupported is offered
 * English rather than left with Italian.
 */
export function suggestedLocale(acceptLanguage: string | null): Locale | null {
	const languages = preferredLanguages(acceptLanguage);
	if (languages.length === 0) return null;
	const match = languages.find((language): language is Locale =>
		locales.includes(language as Locale),
	);
	const locale = match ?? "en";
	return locale === defaultLocale ? null : locale;
}
