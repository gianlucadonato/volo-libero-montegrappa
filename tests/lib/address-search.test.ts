import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const env = vi.hoisted(() => ({
	PHOTON_URL: undefined as string | undefined,
	NEXT_PUBLIC_APP_URL: "http://localhost:3000",
}));

vi.mock("server-only", () => ({}));
vi.mock("@/env", () => ({ env }));

import { italianProvinceCode } from "@/i18n/italian-provinces";
import {
	formatStreet,
	searchAddresses,
	searchPlaces,
	toPlace,
	toSuggestion,
	typedHouseNumber,
} from "@/lib/address-search";

// Real Photon results.
const house = {
	osm_type: "N",
	osm_id: 4782454186,
	type: "house",
	housenumber: "24",
	street: "Via Guido Reni",
	city: "Pieve di Cento",
	county: "Bologna",
	state: "Emilia-Romagna",
	country: "Italia",
	postcode: "40066",
	countrycode: "IT",
};

describe("toSuggestion", () => {
	it("maps an Italian house onto the form's fields", () => {
		expect(toSuggestion(house)).toEqual({
			id: "N4782454186",
			label: "Via Guido Reni, 24",
			description: "40066 Pieve di Cento (BO), Italia",
			address: {
				streetAddress: "Via Guido Reni, 24",
				city: "Pieve di Cento",
				zipCode: "40066",
				province: "BO",
				state: "ITA",
			},
		});
	});

	it("uses the street, not the shop, of a house with a name", () => {
		const s = toSuggestion({
			...house,
			name: "Centroveneto Bassano Banca",
			street: "Via Roma",
			housenumber: "10",
		});
		expect(s?.label).toBe("Via Roma, 10");
	});

	it("takes a street result's name as the street", () => {
		const s = toSuggestion({
			type: "street",
			name: "Via dei Colli",
			city: "Romano d'Ezzelino",
			county: "Vicenza",
			countrycode: "IT",
		});
		expect(s?.address).toMatchObject({
			streetAddress: "Via dei Colli",
			province: "VI",
			zipCode: "",
		});
	});

	it("keeps the typed house number for a street that has none", () => {
		const street = {
			type: "street",
			name: "Via Guido Reni",
			postcode: "35100",
			city: "Padova",
			county: "Padova",
			countrycode: "IT",
		};
		expect(toSuggestion(street, "24")?.address).toMatchObject({
			streetAddress: "Via Guido Reni, 24",
			province: "PD",
		});
		// A house's own number wins over the typed one.
		expect(toSuggestion(house, "99")?.label).toBe("Via Guido Reni, 24");
	});

	it("keeps the county as the province abroad", () => {
		const s = toSuggestion({
			type: "house",
			street: "Hauptstraße",
			housenumber: "3",
			city: "Innsbruck",
			county: "Innsbruck",
			state: "Tirol",
			countrycode: "AT",
		});
		expect(s?.address).toMatchObject({
			streetAddress: "Hauptstraße 3",
			province: "Innsbruck",
			state: "AUT",
		});
	});

	it("skips results without a street", () => {
		expect(toSuggestion({ type: "city", name: "Bassano" })).toBeNull();
	});
});

describe("typedHouseNumber", () => {
	it.each([
		["via guido reni 24 padova", "24"],
		["via roma 12a", "12a"],
		["via roma, 3/b, bassano", "3/b"],
		["via roma 36061 bassano", undefined],
		["via roma", undefined],
	])("%s", (query, expected) => {
		expect(typedHouseNumber(query)).toBe(expected);
	});
});

describe("formatStreet", () => {
	it.each([
		["Via Roma", "12", "IT", "Via Roma, 12"],
		["Marienplatz", "8", "DE", "Marienplatz 8"],
		["Rue de Rivoli", "99", "FR", "99 Rue de Rivoli"],
		["Oxford Street", "200", "GB", "200 Oxford Street"],
		["Slovenska cesta", undefined, "SI", "Slovenska cesta"],
	])("%s %s in %s", (street, number, country, expected) => {
		expect(formatStreet(street, number, country)).toBe(expected);
	});
});

describe("italianProvinceCode", () => {
	it.each([
		["Vicenza", "VI"],
		["Provincia di Trento", "TN"],
		["Bolzano - Bozen", "BZ"],
		["Casteddu/Cagliari", "CA"],
		["Tàttari/Sassari", "SS"],
		["Roma Capitale", "RM"],
		["Forlì-Cesena", "FC"],
		["Barletta-Andria-Trani", "BT"],
		["Monza e della Brianza", "MB"],
		["Reggio Calabria", "RC"],
		["Città metropolitana di Milano", "MI"],
		["Sulcis Iglesiente", "CI"],
	])("%s is %s", (name, code) => {
		expect(italianProvinceCode(name)).toBe(code);
	});

	it("falls back on the region for Aosta, which has no province", () => {
		expect(italianProvinceCode(undefined, "Valle d'Aosta")).toBe("AO");
	});

	it("is empty for an unknown name", () => {
		expect(italianProvinceCode("Atlantide", "Veneto")).toBe("");
	});
});

describe("searchAddresses", () => {
	const fetchMock = vi.fn();
	beforeEach(() => {
		env.PHOTON_URL = undefined;
		fetchMock.mockReset();
		vi.stubGlobal("fetch", fetchMock);
	});
	afterEach(() => vi.unstubAllGlobals());

	it("asks for houses and streets near the club, without duplicates", async () => {
		fetchMock.mockResolvedValue(
			Response.json({
				features: [
					{ properties: { ...house, name: "Shop A" } },
					{ properties: { ...house, osm_id: 1, name: "Shop B" } },
					{ properties: { type: "city", name: "Bologna" } },
				],
			}),
		);
		const suggestions = await searchAddresses("via guido reni 24");
		expect(suggestions).toHaveLength(1);

		const url = new URL(fetchMock.mock.calls[0][0]);
		expect(url.origin).toBe("https://photon.komoot.io");
		expect(url.searchParams.get("q")).toBe("via guido reni 24");
		expect(url.searchParams.getAll("layer")).toEqual(["house", "street"]);
		expect(url.searchParams.get("lat")).toBeTruthy();
	});

	it("uses PHOTON_URL when set", async () => {
		env.PHOTON_URL = "https://photon.example.org";
		fetchMock.mockResolvedValue(Response.json({ features: [] }));
		await searchAddresses("via roma");
		expect(fetchMock.mock.calls[0][0]).toMatch(
			/^https:\/\/photon\.example\.org\/api\/\?/,
		);
	});

	it("fails with 502 when Photon fails", async () => {
		fetchMock.mockResolvedValue(new Response("busy", { status: 503 }));
		await expect(searchAddresses("via roma")).rejects.toMatchObject({
			output: { statusCode: 502 },
		});
	});
});

describe("toPlace", () => {
	const at = { type: "Point", coordinates: [11.77, 45.78] };

	it("names a venue, then says where it is", () => {
		expect(
			toPlace({
				properties: {
					...house,
					type: "house",
					name: "Garden Relais",
				},
				geometry: at,
			}),
		).toEqual({
			id: "N4782454186",
			label: "Garden Relais",
			description: "Via Guido Reni, 24, Pieve di Cento (BO), Italia",
			city: "Pieve di Cento",
			lat: 45.78,
			lon: 11.77,
		});
	});

	it("takes the street as the name of an address without one", () => {
		expect(toPlace({ properties: house, geometry: at })?.label).toBe(
			"Via Guido Reni, 24",
		);
	});

	it("does not repeat a town's name in its description", () => {
		expect(
			toPlace({
				properties: {
					type: "city",
					name: "Bassano del Grappa",
					city: "Bassano del Grappa",
					county: "Vicenza",
					country: "Italia",
					countrycode: "IT",
				},
				geometry: at,
			})?.description,
		).toBe("Vicenza, Italia");
	});

	it("skips results without coordinates", () => {
		expect(toPlace({ properties: house })).toBeNull();
	});
});

describe("searchPlaces", () => {
	const fetchMock = vi.fn();
	beforeEach(() => {
		env.PHOTON_URL = undefined;
		fetchMock.mockReset();
		vi.stubGlobal("fetch", fetchMock);
	});
	afterEach(() => vi.unstubAllGlobals());

	it("asks for any kind of place near the club", async () => {
		fetchMock.mockResolvedValue(
			Response.json({
				features: [
					{
						properties: { type: "city", name: "Borso del Grappa" },
						geometry: { coordinates: [11.8, 45.82] },
					},
				],
			}),
		);
		const places = await searchPlaces("borso");
		expect(places).toHaveLength(1);
		expect(places[0]).toMatchObject({ label: "Borso del Grappa", lat: 45.82 });

		const url = new URL(fetchMock.mock.calls[0][0]);
		expect(url.searchParams.getAll("layer")).toEqual([]);
		expect(url.searchParams.get("lat")).toBeTruthy();
	});
});
