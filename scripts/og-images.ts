/**
 * Writes the link-preview copies of the page banners listed in
 * `config/og-images.ts` to `public/_static/og/`. Run with `pnpm og:images`
 * after changing that list or one of its photos, then commit the JPEGs.
 */
import { mkdir } from "node:fs/promises";
import sharp from "sharp";
import {
	OG_IMAGE_HEIGHT,
	OG_IMAGE_SOURCES,
	OG_IMAGE_WIDTH,
	type OgImageName,
	ogImagePath,
} from "@/config/og-images";

await mkdir("public/_static/og", { recursive: true });

for (const [name, source] of Object.entries(OG_IMAGE_SOURCES) as [
	OgImageName,
	(typeof OG_IMAGE_SOURCES)[OgImageName],
][]) {
	const out = `public${ogImagePath(name)}`;
	const { size } = await sharp(source.src)
		.resize(OG_IMAGE_WIDTH, OG_IMAGE_HEIGHT, {
			fit: "cover",
			position: "position" in source ? source.position : "centre",
		})
		.flatten({ background: "#ffffff" })
		// WhatsApp drops previews whose image is too heavy: stay well under 300 KB.
		.jpeg({ quality: 80, mozjpeg: true })
		.toFile(out);
	console.log(`${out} (${Math.round(size / 1024)} KB)`);
}
