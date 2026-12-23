import {
	DeleteObjectsCommand,
	GetObjectCommand,
	HeadObjectCommand,
	ListObjectsV2Command,
	PutObjectCommand,
	S3Client,
	type S3ClientConfig,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "@/env";

const maxUploadTtlSeconds = 300;

// S3 hard limit for a single DeleteObjects request.
const maxKeysPerDeleteBatch = 1000;

let client: S3Client | undefined;

function getS3Client() {
	client ??= createS3Client();
	return client;
}

function createS3Client(options: S3ClientConfig = {}) {
	if (!env.AWS_REGION || !env.AWS_ACCESS_KEY_ID || !env.AWS_SECRET_ACCESS_KEY) {
		throw new Error("S3 is not configured: missing AWS credentials or region");
	}

	return new S3Client({
		...options,
		region: env.AWS_REGION,
		credentials: {
			accessKeyId: env.AWS_ACCESS_KEY_ID,
			secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
		},
	});
}

/**
 * A link that lets a browser PUT one object, without our credentials. S3
 * refuses any other content type or size: both are part of the signature.
 */
export async function createUploadUrl(params: {
	bucket: string;
	objectKey: string;
	contentType: string;
	contentLength: number;
}) {
	const command = new PutObjectCommand({
		Bucket: params.bucket,
		Key: params.objectKey,
		ContentType: params.contentType,
		ContentLength: params.contentLength,
	});

	// By default the SDK signs the checksum of the body, which is empty here, and
	// S3 would then refuse the real file.
	const signingClient = createS3Client({
		requestChecksumCalculation: "WHEN_REQUIRED",
	});
	const signedUrl = await getSignedUrl(signingClient, command, {
		expiresIn: maxUploadTtlSeconds,
		signableHeaders: new Set(["content-type"]),
	});

	return { signedUrl, expiresIn: maxUploadTtlSeconds };
}

/**
 * Uploads an object. `cacheControl` is worth setting for public assets whose
 * filenames are content-stable, so browsers and the CDN can keep them forever.
 */
export async function putObject(params: {
	bucket: string;
	objectKey: string;
	body: Uint8Array;
	contentType: string;
	cacheControl?: string;
}) {
	return getS3Client().send(
		new PutObjectCommand({
			Bucket: params.bucket,
			Key: params.objectKey,
			Body: params.body,
			ContentType: params.contentType,
			CacheControl: params.cacheControl,
		}),
	);
}

/**
 * Lists the top-level "folders" of a bucket, i.e. the common prefixes before
 * the first "/". Returns them without the trailing slash.
 */
export async function listTopLevelPrefixes(bucket: string) {
	const prefixes: string[] = [];
	let continuationToken: string | undefined;

	do {
		const result = await getS3Client().send(
			new ListObjectsV2Command({
				Bucket: bucket,
				Delimiter: "/",
				ContinuationToken: continuationToken,
			}),
		);

		for (const commonPrefix of result.CommonPrefixes ?? []) {
			if (commonPrefix.Prefix) {
				prefixes.push(commonPrefix.Prefix.replace(/\/$/, ""));
			}
		}

		continuationToken = result.NextContinuationToken;
	} while (continuationToken);

	return prefixes;
}

/**
 * Deletes objects by key. Missing keys are fine, so a failed run can be
 * repeated. S3 answers 200 even when it refuses some keys: that throws here.
 */
export async function deleteObjects(params: {
	bucket: string;
	objectKeys: string[];
}) {
	for (let i = 0; i < params.objectKeys.length; i += maxKeysPerDeleteBatch) {
		const batch = params.objectKeys.slice(i, i + maxKeysPerDeleteBatch);
		const result = await getS3Client().send(
			new DeleteObjectsCommand({
				Bucket: params.bucket,
				Delete: { Objects: batch.map((Key) => ({ Key })), Quiet: true },
			}),
		);
		const [failed] = result.Errors ?? [];
		if (failed) {
			throw new Error(
				`S3 refused to delete ${result.Errors?.length} objects: ${failed.Code} on ${failed.Key}`,
			);
		}
	}
}

/**
 * Deletes every object under a prefix, paginating the listing and batching the
 * deletes. Returns the number of deleted objects.
 */
export async function deletePrefix(params: { bucket: string; prefix: string }) {
	const s3Client = getS3Client();
	let deletedCount = 0;
	let continuationToken: string | undefined;

	do {
		const result = await s3Client.send(
			new ListObjectsV2Command({
				Bucket: params.bucket,
				Prefix: params.prefix,
				ContinuationToken: continuationToken,
			}),
		);

		const keys = (result.Contents ?? [])
			.map((object) => object.Key)
			.filter((key): key is string => Boolean(key));

		for (let i = 0; i < keys.length; i += maxKeysPerDeleteBatch) {
			const batch = keys.slice(i, i + maxKeysPerDeleteBatch);
			await s3Client.send(
				new DeleteObjectsCommand({
					Bucket: params.bucket,
					Delete: {
						Objects: batch.map((key) => ({ Key: key })),
						Quiet: true,
					},
				}),
			);
			deletedCount += batch.length;
		}

		continuationToken = result.NextContinuationToken;
	} while (continuationToken);

	return deletedCount;
}

/** An object's size and type, or undefined when the key is missing. */
export async function getObjectInfo(params: {
	bucket: string;
	objectKey: string;
}) {
	try {
		const result = await getS3Client().send(
			new HeadObjectCommand({ Bucket: params.bucket, Key: params.objectKey }),
		);
		return { size: result.ContentLength, contentType: result.ContentType };
	} catch (error) {
		if (error instanceof Error && error.name === "NotFound") return undefined;
		throw error;
	}
}

/**
 * Downloads an object into memory. Returns undefined when the key is missing so
 * callers can answer 404 instead of throwing.
 */
export async function getObjectBytes(params: {
	bucket: string;
	objectKey: string;
}) {
	try {
		const result = await getS3Client().send(
			new GetObjectCommand({
				Bucket: params.bucket,
				Key: params.objectKey,
			}),
		);

		const bytes = await result.Body?.transformToByteArray();
		return bytes ? Buffer.from(bytes) : undefined;
	} catch (error) {
		if (
			error instanceof Error &&
			(error.name === "NoSuchKey" || error.name === "NotFound")
		) {
			return undefined;
		}
		throw error;
	}
}
