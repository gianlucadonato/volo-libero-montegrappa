import { describe, expect, it } from "vitest";
import { preferredLanguages, suggestedLocale } from "@/lib/locale-suggestion";

describe("preferredLanguages", () => {
	it("orders by weight and keeps the header order on ties", () => {
		expect(
			preferredLanguages("fr;q=0.5, de-CH, en-US;q=0.9, de;q=0.9"),
		).toEqual(["de", "en", "de", "fr"]);
	});

	it("drops wildcards, zero weights and empty headers", () => {
		expect(preferredLanguages("*, en;q=0, it")).toEqual(["it"]);
		expect(preferredLanguages("")).toEqual([]);
		expect(preferredLanguages(null)).toEqual([]);
	});
});

describe("suggestedLocale", () => {
	it("offers nothing to Italian readers", () => {
		expect(suggestedLocale("it-IT,it;q=0.9,en-US;q=0.8")).toBeNull();
	});

	it("offers the first supported language", () => {
		expect(suggestedLocale("de-AT,de;q=0.9,en;q=0.8")).toBe("de");
		expect(suggestedLocale("en-GB,en;q=0.9,it;q=0.8")).toBe("en");
		expect(suggestedLocale("fr-FR,fr;q=0.9,de;q=0.8")).toBe("de");
	});

	it("stays quiet when Italian comes before the other supported languages", () => {
		expect(suggestedLocale("fr-FR,it;q=0.9,en;q=0.8")).toBeNull();
	});

	it("offers English when none of the languages is supported", () => {
		expect(suggestedLocale("fr-FR,fr;q=0.9")).toBe("en");
	});

	it("offers nothing without a header (bots, curl)", () => {
		expect(suggestedLocale(null)).toBeNull();
	});
});
