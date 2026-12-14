import "server-only";

import Boom from "@hapi/boom";
import { env } from "@/env";
import { countries } from "@/i18n/countries";
import { italianProvinceCode } from "@/i18n/italian-provinces";

/**
 * Address autocomplete for the profile form, through Photon: a free geocoder
 * over OpenStreetMap data (https://photon.komoot.io). Called from our API
 * route rather than the browser, so it can be swapped or self-hosted
 * (`PHOTON_URL`) without touching the client. komoot's public instance is
 * free under a fair-use policy, with no guarantee: if it fails, the form's
 * address is a plain text field.
 */

const DEFAULT_PHOTON_URL = "https://photon.komoot.io";

/** Ranks addresses near the club (Bassano del Grappa) first. */
const BIAS = { lat: "45.766", lon: "11.734" };

/** The profile form's address fields. */
export type AddressFields = {
	streetAddress: string;
	city: string;
	zipCode: string;
	province: string;
	/** ISO 3166-1 alpha-3, the format of the form's country field. */
	state: string;
};

export type AddressSuggestion = {
	id: string;
	/** The street part, e.g. "Via Roma, 12". */
	label: string;
	/** The rest, e.g. "36061 Bassano del Grappa (VI), Italia". */
	description: string;
	address: AddressFields;
};

/** The properties of a Photon (GeoJSON) feature that we use. */
export type PhotonProperties = {
	osm_type?: string;
	osm_id?: number;
	type?: string;
	name?: string;
	street?: string;
	housenumber?: string;
	postcode?: string;
	city?: string;
	district?: string;
	county?: string;
	state?: string;
	country?: string;
	countrycode?: string;
};

// Some entries of the list (historical states) have no alpha-2 code.
const iso3ByIso2 = new Map<string, string>(
	Object.values(countries).flatMap((c) =>
		c.iso3361_2_characters?.length === 2
			? [[c.iso3361_2_characters, c.iso3361_3_characters]]
			: [],
	),
);

export async function searchAddresses(
	query: string,
): Promise<AddressSuggestion[]> {
	const params = new URLSearchParams({
		q: query,
		limit: "8",
		lat: BIAS.lat,
		lon: BIAS.lon,
	});
	// Buildings with a house number, and streets for addresses without one.
	params.append("layer", "house");
	params.append("layer", "street");

	const base = env.PHOTON_URL ?? DEFAULT_PHOTON_URL;
	const res = await fetch(`${base}/api/?${params}`, {
		headers: {
			"User-Agent": `${env.NEXT_PUBLIC_APP_URL} address autocomplete`,
		},
		signal: AbortSignal.timeout(5000),
	});
	if (!res.ok) {
		throw Boom.badGateway(`Photon responded ${res.status}`);
	}
	const body: { features?: { properties?: PhotonProperties }[] } =
		await res.json();

	const seen = new Set<string>();
	return (body.features ?? [])
		.flatMap(({ properties }) => {
			const suggestion =
				properties && toSuggestion(properties, typedHouseNumber(query));
			// Several shops at one address come back as separate results.
			const key = suggestion && `${suggestion.label}|${suggestion.description}`;
			if (!suggestion || !key || seen.has(key)) return [];
			seen.add(key);
			return [suggestion];
		})
		.slice(0, 5);
}

/**
 * The house number in a query: a word that starts with a digit, such as "24",
 * "24a" or "24/b". Not a zip code (five digits or more).
 */
export function typedHouseNumber(query: string) {
	return query
		.split(/[\s,]+/)
		.find((word) => /^\d{1,4}[a-z]?(\/\w+)?$/i.test(word));
}

/** Countries that write the house number before the street. */
const NUMBER_FIRST = new Set([
	"AU",
	"BE",
	"CA",
	"FR",
	"GB",
	"IE",
	"IL",
	"LU",
	"MC",
	"NZ",
	"US",
]);

/** The street with its house number, the way the country writes it. */
export function formatStreet(
	street: string,
	number: string | undefined,
	countryCode: string,
) {
	if (!number) return street;
	if (countryCode === "IT") return `${street}, ${number}`; // "Via Roma, 12"
	if (NUMBER_FIRST.has(countryCode)) return `${number} ${street}`; // "99 Rue de Rivoli"
	return `${street} ${number}`; // "Marienplatz 8"
}

/** A Photon result, as a suggestion carrying the form's address fields. */
export function toSuggestion(
	p: PhotonProperties,
	/** The house number in the user's query, for streets that have none. */
	typedNumber?: string,
): AddressSuggestion | null {
	// A street result has its name in `name`; a house has it in `street` (and
	// `name` is the shop or building there, if any).
	const street = p.type === "street" ? p.name : p.street;
	if (!street) return null;

	const countryCode = p.countrycode?.toUpperCase() ?? "";
	const italian = countryCode === "IT";
	// OpenStreetMap lacks the house numbers of many streets (most of Padova):
	// rather than drop the one typed, keep it.
	const number =
		p.housenumber || (p.type === "street" ? typedNumber : undefined);
	const streetAddress = formatStreet(street, number, countryCode);
	const city = p.city || p.district || "";
	const province = italian
		? // Aosta has no province in OpenStreetMap, only the region.
			italianProvinceCode(p.county, p.state)
		: p.county || p.state || "";

	const place = [p.postcode, city].filter(Boolean).join(" ");
	const description = [
		italian && province ? `${place} (${province})` : place,
		p.country,
	]
		.filter(Boolean)
		.join(", ");

	return {
		id: `${p.osm_type ?? ""}${p.osm_id ?? streetAddress}`,
		label: streetAddress,
		description,
		address: {
			streetAddress,
			city,
			zipCode: p.postcode ?? "",
			province,
			state: iso3ByIso2.get(countryCode) ?? "",
		},
	};
}
