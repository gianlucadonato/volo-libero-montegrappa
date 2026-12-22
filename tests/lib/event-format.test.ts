import { describe, expect, it } from "vitest";
import { mapsUrl, placeName } from "@/lib/event-format";

describe("mapsUrl", () => {
	it("pins the coordinates of a picked place", () => {
		expect(mapsUrl({ lat: 45.78, lon: 11.77 })).toBe(
			"https://www.google.com/maps/search/?api=1&query=45.78%2C11.77",
		);
	});

	it("searches for text typed by hand", () => {
		expect(mapsUrl(" Garden Relais, Romano ")).toBe(
			"https://www.google.com/maps/search/?api=1&query=Garden%20Relais%2C%20Romano",
		);
	});

	it("is empty without a location", () => {
		expect(mapsUrl("  ")).toBe("");
	});
});

describe("placeName", () => {
	it("adds the town to the place's name", () => {
		expect(
			placeName({ label: "Garden Relais", city: "Romano d'Ezzelino" }),
		).toBe("Garden Relais, Romano d'Ezzelino");
	});

	it("is the name alone for a town", () => {
		expect(placeName({ label: "Bassano del Grappa", city: "" })).toBe(
			"Bassano del Grappa",
		);
	});
});
