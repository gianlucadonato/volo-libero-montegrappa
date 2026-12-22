import { randomUUID } from "node:crypto";
import sharp, { type Sharp } from "sharp";
import { GALLERY_PREFIX, XC_PUBLIC_ASSETS_BASE_URL } from "@/config/constants";
import {
	publicImageCacheControl,
	publicImageContentType,
	publicImageQuality,
} from "@/lib/public-images";
import { putObject } from "@/lib/s3";
import { getXcPublicBucket } from "@/lib/xc-assets";

/**
 * Gallery photos, stored in the public assets bucket in two sizes: a large one
 * for the lightbox and a thumbnail for the grids. Both are served as they are,
 * without Next's image optimizer: an album can hold hundreds of photos.
 *
 * The re-encode also drops the metadata, GPS position included.
 *
 * Not marked "server-only", like `lib/public-images.ts`, so scripts can use it.
 */
export const galleryPhotoMaxSide = 2000;
/** The thumbnail's short side: the grids crop it to a square. */
export const galleryThumbShortSide = 480;

const toJpeg = (image: Sharp) =>
	image
		.flatten({ background: "#ffffff" })
		.jpeg({ quality: publicImageQuality, mozjpeg: true })
		.toBuffer({ resolveWithObject: true });

export async function processGalleryPhoto(input: Uint8Array) {
	const large = await toJpeg(
		sharp(input).rotate().resize({
			width: galleryPhotoMaxSide,
			height: galleryPhotoMaxSide,
			fit: "inside",
			withoutEnlargement: true,
		}),
	);
	const thumb = await toJpeg(
		sharp(input).rotate().resize({
			width: galleryThumbShortSide,
			height: galleryThumbShortSide,
			fit: "outside",
			withoutEnlargement: true,
		}),
	);
	return {
		large: large.data,
		thumb: thumb.data,
		width: large.info.width,
		height: large.info.height,
	};
}

/** Uploads both sizes and returns the fields a `Photo` row needs. */
export async function uploadGalleryPhoto(input: Uint8Array) {
	const { large, thumb, width, height } = await processGalleryPhoto(input);
	const id = randomUUID();
	const upload = async (name: string, body: Buffer) => {
		const objectKey = `${GALLERY_PREFIX}${name}`;
		await putObject({
			bucket: getXcPublicBucket(),
			objectKey,
			body,
			contentType: publicImageContentType,
			cacheControl: publicImageCacheControl,
		});
		return `${XC_PUBLIC_ASSETS_BASE_URL}/${objectKey}`;
	};
	const [url, thumbUrl] = await Promise.all([
		upload(`${id}.jpg`, large),
		upload(`${id}-thumb.jpg`, thumb),
	]);
	return { url, thumbUrl, width, height };
}
