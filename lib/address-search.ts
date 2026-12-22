import "server-only";

import Boom from "@hapi/boom";
import { env } from "@/env";
import { countries } from "@/i18n/countries";
import { italianProvinceCode } from "@/i18n/italian-provinces";

/**
 * Address autocomplete for the profile form, and place search for the event
 * form, through Photon: a free geocoder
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

/** A place for the event form: a venue, a landing field, a town or an address. */
export type PlaceSuggestion = {
	id: string;
	/** The place's own name, or its street, e.g. "Garden Relais". */
	label: string;
	/** Where it is, e.g. "Via Roma, 12, Romano d'Ezzelino (VI), Italia". */
	description: string;
	/** The town it is in, empty when it is the town itself. */
	city: string;
	lat: number;
	lon: number;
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

type PhotonFeature = {
	properties?: PhotonProperties;
	geometry?: { type?: string; coordinates?: number[] };
};

/** Photon's results for a query, near the club first. */
async function photon(
	query: string,
	layers: string[] = [],
): Promise<PhotonFeature[]> {
	const params = new URLSearchParams({
		q: query,
		limit: "8",
		lat: BIAS.lat,
		lon: BIAS.lon,
	});
	for (const layer of layers) params.append("layer", layer);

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
	const body: { features?: PhotonFeature[] } = await res.json();
	return body.features ?? [];
}

/** The first five suggestions, without repeating a label and description. */
function distinct<T extends { label: string; description: string }>(
	items: (T | null)[],
) {
	const seen = new Set<string>();
	return items
		.filter((item): item is T => {
			if (!item) return false;
			const key = `${item.label}|${item.description}`;
			if (seen.has(key)) return false;
			seen.add(key);
			return true;
		})
		.slice(0, 5);
}

export async function searchAddresses(
	query: string,
): Promise<AddressSuggestion[]> {
	// Buildings with a house number, and streets for addresses without one.
	const features = await photon(query, ["house", "street"]);
	const number = typedHouseNumber(query);
	// Several shops at one address come back as separate results.
	return distinct(
		features.map(({ properties }) =>
			properties ? toSuggestion(properties, number) : null,
		),
	);
}

/** Any kind of place (venues, towns, addresses), with its coordinates. */
export async function searchPlaces(query: string): Promise<PlaceSuggestion[]> {
	const features = await photon(query);
	return distinct(features.map(toPlace));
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

/** A Photon result as a place: its name first, then where it is. */
export function toPlace({
	properties: p,
	geometry,
}: PhotonFeature): PlaceSuggestion | null {
	const [lon, lat] = geometry?.coordinates ?? [];
	if (!p || typeof lat !== "number" || typeof lon !== "number") return null;

	const countryCode = p.countrycode?.toUpperCase() ?? "";
	const italian = countryCode === "IT";
	const street = p.street
		? formatStreet(p.street, p.housenumber, countryCode)
		: "";
	const city = p.city || p.district || "";
	const province = italian
		? italianProvinceCode(p.county, p.state)
		: p.county || "";

	const label = p.name || street || city;
	if (!label) return null;
	// A town is its own name: what is left to say is its county and country.
	const where = [street, city]
		.filter((part) => part && part !== label)
		.join(", ");
	const description = [
		where && italian && province ? `${where} (${province})` : where || p.county,
		p.country,
	]
		.filter(Boolean)
		.join(", ");

	return {
		id: `${p.osm_type ?? ""}${p.osm_id ?? `${lat},${lon}`}`,
		label,
		description,
		city: city === label ? "" : city,
		lat,
		lon,
	};
}
