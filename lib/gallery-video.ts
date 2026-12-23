import {
	BlobSource,
	BufferTarget,
	CanvasSink,
	Conversion,
	Input,
	MATROSKA,
	MP4,
	Mp4OutputFormat,
	Output,
	QTFF,
	Quality,
	WEBM,
} from "mediabunny";
import {
	GALLERY_VIDEO_CONTENT_TYPE,
	GALLERY_VIDEO_MAX_MINUTES,
} from "@/config/constants";

/**
 * Prepares a gallery video in the admin's browser: the server has no video
 * tools, and the files are too big to pass through it. Loaded on demand, as
 * the library is only needed when a video is picked.
 *
 * The result is a new MP4 that every browser plays (H.264 and AAC, up to
 * 1080p), with only the picture and the sound. Phones and drones also write
 * where a video was filmed, in the metadata, in extra tracks or inside the
 * picture data, and our files are public. So the picture is always encoded
 * again, even when the original is already H.264.
 */
const maxLongSide = 1920;
const maxFrameRate = 60;
const maxBitrate = 6_000_000;
/** H.264 needs more bits than newer formats for the same picture. */
const bitrateMargin = 1.5;
/** Skips the first instant, often black or blurred. */
const posterSecond = 1;

export class GalleryVideoError extends Error {
	constructor(readonly reason: "too_long" | "unsupported") {
		super(`Video refused: ${reason}`);
	}
}

const openVideo = (file: Blob) =>
	new Input({
		source: new BlobSource(file),
		formats: [MP4, QTFF, WEBM, MATROSKA],
	});

async function grabPoster(video: Blob, duration: number) {
	using input = openVideo(video);
	const track = await input.getPrimaryVideoTrack();
	if (!track) throw new GalleryVideoError("unsupported");
	const sink = new CanvasSink(track);
	const time = Math.min(posterSecond, duration / 2);
	const frame =
		(await sink.getCanvas(time)) ??
		(await sink.getCanvas(await track.getFirstTimestamp()));
	if (!frame) throw new GalleryVideoError("unsupported");
	const { canvas } = frame;
	const type = "image/jpeg";
	const blob =
		canvas instanceof OffscreenCanvas
			? await canvas.convertToBlob({ type, quality: 0.92 })
			: await new Promise<Blob | null>((resolve) =>
					canvas.toBlob(resolve, type, 0.92),
				);
	if (!blob) throw new Error("Could not save the still image");
	return new File([blob], "poster.jpg", { type });
}

export async function prepareGalleryVideo(
	file: File,
	onProgress: (progress: number) => void,
) {
	using input = openVideo(file);
	if (!(await input.canRead())) throw new GalleryVideoError("unsupported");
	const track = await input.getPrimaryVideoTrack();
	if (!track) throw new GalleryVideoError("unsupported");
	const duration = await input.computeDuration();
	if (duration > GALLERY_VIDEO_MAX_MINUTES * 60) {
		throw new GalleryVideoError("too_long");
	}

	const [width, height, stats] = await Promise.all([
		track.getDisplayWidth(),
		track.getDisplayHeight(),
		track.computePacketStats(),
	]);
	const scale = Math.min(1, maxLongSide / Math.max(width, height));
	// H.264 needs even sides.
	const even = (side: number) =>
		Math.max(2, Math.round((side * scale) / 2) * 2);

	const target = new BufferTarget();
	const conversion = await Conversion.init({
		input,
		output: new Output({
			// The index goes first, so playback starts before the whole download.
			format: new Mp4OutputFormat({ fastStart: "in-memory" }),
			target,
		}),
		// Leaves out subtitle and data tracks: drones write positions there.
		tracks: "primary",
		video: {
			codec: "avc",
			forceTranscode: true,
			width: even(width),
			height: even(height),
			fit: "fill",
			// Baked in: players disagree on rotation marks.
			allowTransformationMetadata: false,
			quality: new Quality({
				// A small clip stays small.
				bitrate: Math.round(
					Math.min(maxBitrate, stats.averageBitrate * bitrateMargin),
				),
			}),
			...(stats.averagePacketRate > maxFrameRate + 1 && {
				frameRate: maxFrameRate,
			}),
		},
		audio: { codec: "aac" },
		tags: () => ({}),
		showWarnings: false,
	});
	// Never publish a video that silently lost its picture or its sound.
	if (!conversion.isValid || conversion.discardedTracks.length > 0) {
		throw new GalleryVideoError("unsupported");
	}
	conversion.onProgress = onProgress;
	await conversion.execute();
	if (!target.buffer) throw new Error("The conversion produced no file");

	const video = new Blob([target.buffer], { type: GALLERY_VIDEO_CONTENT_TYPE });
	return {
		video,
		// Taken from the result, which also proves that it can be played.
		poster: await grabPoster(video, duration),
		duration: Math.round(duration),
	};
}

/** `fetch` cannot report upload progress, hence XMLHttpRequest. */
export function putWithProgress(
	{
		uploadUrl,
		headers,
	}: { uploadUrl: string; headers: Record<string, string> },
	body: Blob,
	onProgress: (progress: number) => void,
) {
	return new Promise<void>((resolve, reject) => {
		const request = new XMLHttpRequest();
		request.open("PUT", uploadUrl);
		for (const [name, value] of Object.entries(headers)) {
			request.setRequestHeader(name, value);
		}
		request.upload.onprogress = ({ loaded, total }) =>
			onProgress(total > 0 ? loaded / total : 0);
		request.onload = () =>
			request.status >= 200 && request.status < 300
				? resolve()
				: reject(new Error(`Upload refused: ${request.status}`));
		request.onerror = () => reject(new Error("Upload failed"));
		request.send(body);
	});
}
