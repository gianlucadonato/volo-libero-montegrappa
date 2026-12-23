import { expect, it, vi } from "vitest";

vi.mock("@/env", () => ({
	env: {
		AWS_REGION: "eu-central-1",
		AWS_ACCESS_KEY_ID: "id",
		AWS_SECRET_ACCESS_KEY: "secret",
	},
}));

import { createUploadUrl } from "@/lib/s3";

it("signs the type and the size, but not the checksum of an empty body", async () => {
	const { signedUrl } = await createUploadUrl({
		bucket: "b",
		objectKey: "gallery/a.mp4",
		contentType: "video/mp4",
		contentLength: 123,
	});
	const { searchParams } = new URL(signedUrl);
	expect(searchParams.get("X-Amz-SignedHeaders")).toBe(
		"content-length;content-type;host",
	);
	expect([...searchParams.keys()].join()).not.toContain("checksum");
});
