import "server-only";
import { cookies, headers } from "next/headers";
import { type Locale, localeCookie } from "@/i18n/config";
import { suggestedLocale } from "@/lib/locale-suggestion";

export type LanguageBannerText = {
	message: string;
	switch: string;
	stay: string;
};

/**
 * The language banner to show, if any: only to visitors who never picked a
 * language and whose browser asks for one other than Italian. The text is
 * in the suggested language, since the visitor may not read Italian.
 */
export async function languageBanner(): Promise<{
	locale: Locale;
	text: LanguageBannerText;
} | null> {
	if ((await cookies()).has(localeCookie)) return null;
	const locale = suggestedLocale((await headers()).get("accept-language"));
	if (!locale) return null;
	const messages = (await import(`../messages/${locale}.json`)).default;
	return { locale, text: messages.LanguageBanner };
}
