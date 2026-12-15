"use server";

import { cookies } from "next/headers";
import {
	defaultLocale,
	type Locale,
	localeCookie,
	locales,
} from "@/i18n/config";

export async function getUserLocale(): Promise<Locale> {
	const cookieStore = await cookies();
	const value = cookieStore.get(localeCookie)?.value;
	// An unknown value (stale or hand-edited cookie) would fail the messages import.
	return locales.includes(value as Locale) ? (value as Locale) : defaultLocale;
}

export async function setUserLocale(locale: Locale) {
	const cookieStore = await cookies();
	// A year, so the choice outlives the browser session.
	cookieStore.set(localeCookie, locale, {
		maxAge: 60 * 60 * 24 * 365,
		path: "/",
		sameSite: "lax",
	});
}
