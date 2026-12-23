import { stat } from "node:fs/promises";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
	OG_IMAGE_HEIGHT,
	OG_IMAGE_SOURCES,
	OG_IMAGE_WIDTH,
	type OgImageName,
	ogImagePath,
} from "@/config/og-images";
import en from "@/messages/en.json";
import itMessages from "@/messages/it.json";

const names = Object.keys(OG_IMAGE_SOURCES) as OgImageName[];

describe("link preview images", () => {
	// A missing or stale file means `pnpm og:images` was not run.
	it.each(names)("%s is a committed 1200×630 JPEG", async (name) => {
		const file = `public${ogImagePath(name)}`;
		const meta = await sharp(file).metadata();
		expect(meta.format).toBe("jpeg");
		expect(meta.width).toBe(OG_IMAGE_WIDTH);
		expect(meta.height).toBe(OG_IMAGE_HEIGHT);
		// WhatsApp skips previews with heavy images.
		expect((await stat(file)).size).toBeLessThan(300 * 1024);
	});
});

describe("page metadata messages", () => {
	it("has the same pages in Italian and English", () => {
		expect(Object.keys(en.Metadata).sort()).toEqual(
			Object.keys(itMessages.Metadata).sort(),
		);
	});

	it.each(Object.entries(itMessages.Metadata))(
		"%s has a title and a description of a sensible length",
		(page, { title, description }) => {
			const english = en.Metadata[page as keyof typeof en.Metadata];
			for (const text of [
				title,
				description,
				english.title,
				english.description,
			]) {
				expect(text.trim()).not.toBe("");
			}
			// Link previews cut descriptions around 160 characters.
			expect(description.length).toBeLessThanOrEqual(160);
			expect(english.description.length).toBeLessThanOrEqual(160);
		},
	);
});
