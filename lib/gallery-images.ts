import { randomUUID } from "node:crypto";
import Boom from "@hapi/boom";
import sharp, { type Sharp } from "sharp";
import { GALLERY_PREFIX, XC_PUBLIC_ASSETS_BASE_URL } from "@/config/constants";
import {
	publicImageCacheControl,
	publicImageContentType,
	publicImageQuality,
} from "@/lib/public-images";
import { deleteObjects, putObject } from "@/lib/s3";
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
	// A corrupt file, or one that only claims to be an image.
	await sharp(input)
		.stats()
		.catch(() => {
			throw Boom.unsupportedMediaType("The file is not a readable image");
		});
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
	const names = [`${id}.jpg`, `${id}-thumb.jpg`];
	const [url, thumbUrl] = names.map(
		(name) => `${XC_PUBLIC_ASSETS_BASE_URL}/${GALLERY_PREFIX}${name}`,
	);
	const results = await Promise.allSettled(
		[large, thumb].map((body, i) =>
			putObject({
				bucket: getXcPublicBucket(),
				objectKey: `${GALLERY_PREFIX}${names[i]}`,
				body,
				contentType: publicImageContentType,
				cacheControl: publicImageCacheControl,
			}),
		),
	);
	const failed = results.find((result) => result.status === "rejected");
	if (failed) {
		// One size may be up already: don't leave it public and forgotten.
		await deleteGalleryFiles([{ url, thumbUrl }]).catch(() => {});
		throw failed.reason;
	}
	return { url, thumbUrl, width, height };
}

/** Deletes both sizes of each photo, so their public URLs stop working. */
export async function deleteGalleryFiles(
	photos: { url: string; thumbUrl: string }[],
) {
	const base = `${XC_PUBLIC_ASSETS_BASE_URL}/`;
	const objectKeys = photos
		.flatMap(({ url, thumbUrl }) => [url, thumbUrl])
		// The bucket holds other media too: never touch anything else.
		.filter((url) => url.startsWith(`${base}${GALLERY_PREFIX}`))
		.map((url) => url.slice(base.length));
	await deleteObjects({ bucket: getXcPublicBucket(), objectKeys });
}
