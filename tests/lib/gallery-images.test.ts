import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/env", () => ({
	env: { AWS_S3_XC_PUBLIC_BUCKET: "vlm-xc-public" },
}));
vi.mock("@/lib/s3", () => ({ putObject: vi.fn() }));

import { XC_PUBLIC_ASSETS_BASE_URL } from "@/config/constants";
import { processGalleryPhoto, uploadGalleryPhoto } from "@/lib/gallery-images";
import { putObject } from "@/lib/s3";

const mockPutObject = vi.mocked(putObject);

const photo = (width: number, height: number) =>
	sharp({ create: { width, height, channels: 3, background: "#3366cc" } });

beforeEach(() => vi.clearAllMocks());

describe("processGalleryPhoto", () => {
	it("caps the long side and makes a thumbnail, for either orientation", async () => {
		const wide = await processGalleryPhoto(
			await photo(3000, 1500).jpeg().toBuffer(),
		);
		expect([wide.width, wide.height]).toEqual([2000, 1000]);
		const thumb = await sharp(wide.thumb).metadata();
		expect([thumb.format, thumb.width, thumb.height]).toEqual([
			"jpeg",
			960,
			480,
		]);

		const tall = await processGalleryPhoto(
			await photo(1500, 3000).jpeg().toBuffer(),
		);
		expect([tall.width, tall.height]).toEqual([1000, 2000]);
	});

	it("does not upscale small photos", async () => {
		const small = await processGalleryPhoto(
			await photo(300, 200).jpeg().toBuffer(),
		);
		expect([small.width, small.height]).toEqual([300, 200]);
	});

	it("applies the camera's rotation and drops the metadata, GPS included", async () => {
		const input = await photo(400, 200)
			.jpeg()
			.withExif({
				IFD0: { Make: "Camera" },
				IFD3: { GPSLatitudeRef: "N", GPSLatitude: "45/1 49/1 0/1" },
			})
			.withMetadata({ orientation: 6 })
			.toBuffer();
		expect((await sharp(input).metadata()).exif).toBeDefined();

		const result = await processGalleryPhoto(input);
		expect([result.width, result.height]).toEqual([200, 400]);
		for (const file of [result.large, result.thumb]) {
			expect((await sharp(file).metadata()).exif).toBeUndefined();
		}
	});
});

describe("uploadGalleryPhoto", () => {
	it("uploads both sizes under the gallery prefix", async () => {
		const result = await uploadGalleryPhoto(
			await photo(100, 50).jpeg().toBuffer(),
		);
		const keys = mockPutObject.mock.calls.map(([params]) => params.objectKey);
		expect(keys).toHaveLength(2);
		expect(keys[0]).toMatch(/^gallery\/[\w-]{36}\.jpg$/);
		expect(keys[1]).toBe(keys[0].replace(".jpg", "-thumb.jpg"));
		expect(result).toEqual({
			url: `${XC_PUBLIC_ASSETS_BASE_URL}/${keys[0]}`,
			thumbUrl: `${XC_PUBLIC_ASSETS_BASE_URL}/${keys[1]}`,
			width: 100,
			height: 50,
		});
	});
});
