"use client";

import { ImagePlus, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	GALLERY_PHOTO_ACCEPTED_TYPES,
	GALLERY_PHOTO_MAX_UPLOAD_MB,
	GALLERY_VIDEO_ACCEPTED_TYPES,
	GALLERY_VIDEO_MAX_MINUTES,
} from "@/config/constants";
import {
	createGalleryVideoUploadApi,
	uploadGalleryPhotoApi,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type { AlbumPhoto } from "@/store/gallery";

/** Uploads running at once: more would only compete for the same connection. */
const PARALLEL_UPLOADS = 2;

type Item = { file: File; position: number };
type Failure = Item & {
	reason: "invalid_type" | "too_big" | "too_long" | "unsupported" | "failed";
};
type VideoProgress = {
	name: string;
	stage: "preparing_video" | "sending_video";
	percent: number;
};

const isVideo = (file: File) =>
	GALLERY_VIDEO_ACCEPTED_TYPES.includes(file.type);

/**
 * Converts a video here in the browser, sends it straight to S3, then adds it
 * to the album with its still image.
 */
async function uploadVideo(
	albumId: string,
	{ file, position }: Item,
	onProgress: (progress: VideoProgress) => void,
) {
	const report = (stage: VideoProgress["stage"]) => (done: number) =>
		onProgress({ name: file.name, stage, percent: Math.floor(done * 100) });
	report("preparing_video")(0);
	const { prepareGalleryVideo, putWithProgress } = await import(
		"@/lib/gallery-video"
	);
	const { video, poster, duration } = await prepareGalleryVideo(
		file,
		report("preparing_video"),
	);
	report("sending_video")(0);
	const { data: upload } = await createGalleryVideoUploadApi(
		albumId,
		video.size,
	);
	if (!upload) throw new Error("Upload refused");
	await putWithProgress(upload, video, report("sending_video"));
	return uploadGalleryPhotoApi(albumId, poster, position, {
		videoId: upload.videoId,
		videoDuration: duration,
	});
}

/** Why a file was refused, when trying again would not help. */
function failureReason(error: unknown): Failure["reason"] {
	// Not `instanceof`: the class lives in the file loaded on demand.
	const reason = error instanceof Error && "reason" in error && error.reason;
	return reason === "too_long" || reason === "unsupported" ? reason : "failed";
}

/**
 * Uploads many photos and videos, each on its own, so one failure never loses the
 * others. The place in the album is set when the files are picked, so they keep
 * their order whichever upload ends first.
 */
export default function PhotoUploader({
	albumId,
	firstPosition,
	onUploaded,
}: {
	albumId: string;
	firstPosition: number;
	onUploaded: (photo: AlbumPhoto) => void;
}) {
	const t = useTranslations("GalleryAdmin");
	const nextPosition = useRef(firstPosition);
	const queue = useRef<Item[]>([]);
	const running = useRef(0);
	const uploaded = useRef(0);
	// One video at a time: converting takes a lot of memory and processor.
	const videos = useRef<Promise<unknown>>(Promise.resolve());
	const [video, setVideo] = useState<VideoProgress | null>(null);
	const [progress, setProgress] = useState({ done: 0, total: 0 });
	const [failures, setFailures] = useState<Failure[]>([]);
	const [isDragging, setIsDragging] = useState(false);
	const isUploading = progress.done < progress.total;

	// Leaving the page would drop the photos still waiting.
	useEffect(() => {
		if (!isUploading) return;
		const warn = (event: BeforeUnloadEvent) => event.preventDefault();
		window.addEventListener("beforeunload", warn);
		return () => window.removeEventListener("beforeunload", warn);
	}, [isUploading]);

	function sendVideo(item: Item) {
		const result = videos.current
			.then(() => uploadVideo(albumId, item, setVideo))
			.finally(() => setVideo(null));
		videos.current = result.catch(() => {});
		return result;
	}

	async function worker() {
		running.current += 1;
		for (let item = queue.current.shift(); item; item = queue.current.shift()) {
			const { file, position } = item;
			try {
				const { data } = await (isVideo(file)
					? sendVideo(item)
					: uploadGalleryPhotoApi(albumId, file, position));
				if (!data) throw new Error("Upload refused");
				uploaded.current += 1;
				onUploaded(data);
			} catch (error) {
				const reason = failureReason(error);
				setFailures((all) => [...all, { file, position, reason }]);
			}
			setProgress(({ done, total }) => ({ done: done + 1, total }));
		}
		running.current -= 1;
		if (running.current > 0) return;
		if (uploaded.current > 0) {
			toast.success(t("upload_done", { count: uploaded.current }));
		}
		uploaded.current = 0;
		setProgress({ done: 0, total: 0 });
	}

	function enqueue(items: Item[]) {
		if (items.length === 0) return;
		queue.current.push(...items);
		setProgress(({ done, total }) => ({ done, total: total + items.length }));
		const free = PARALLEL_UPLOADS - running.current;
		for (let i = 0; i < Math.min(free, items.length); i++) void worker();
	}

	function addFiles(files: File[]) {
		const accepted: Item[] = [];
		const refused: Failure[] = [];
		for (const file of files) {
			const item = { file, position: nextPosition.current++ };
			if (isVideo(file)) {
				// Its limits are checked while preparing it.
				accepted.push(item);
			} else if (!GALLERY_PHOTO_ACCEPTED_TYPES.includes(file.type)) {
				refused.push({ ...item, reason: "invalid_type" });
			} else if (file.size > GALLERY_PHOTO_MAX_UPLOAD_MB * 1024 * 1024) {
				refused.push({ ...item, reason: "too_big" });
			} else accepted.push(item);
		}
		setFailures((all) => [...all, ...refused]);
		enqueue(accepted);
	}

	const retryable = failures.filter(({ reason }) => reason === "failed");

	return (
		<div className="space-y-4">
			<label
				className={cn(
					"flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50/50 px-6 py-10 text-center transition-colors hover:border-brand-navy has-focus-visible:ring-4 has-focus-visible:ring-brand-navy/40",
					isDragging && "border-brand-navy bg-brand-navy/5",
				)}
				onDragOver={(event) => {
					event.preventDefault();
					setIsDragging(true);
				}}
				onDragLeave={() => setIsDragging(false)}
				onDrop={(event) => {
					event.preventDefault();
					setIsDragging(false);
					addFiles(Array.from(event.dataTransfer.files));
				}}
			>
				<ImagePlus className="size-8 text-brand-navy" aria-hidden="true" />
				<span className="font-semibold">{t("upload")}</span>
				<span className="text-sm text-muted-foreground">
					{t("upload_hint", {
						max: GALLERY_PHOTO_MAX_UPLOAD_MB,
						minutes: GALLERY_VIDEO_MAX_MINUTES,
					})}
				</span>
				<input
					type="file"
					multiple
					accept={[
						...GALLERY_PHOTO_ACCEPTED_TYPES,
						...GALLERY_VIDEO_ACCEPTED_TYPES,
					].join(",")}
					className="sr-only"
					onChange={(event) => {
						addFiles(Array.from(event.target.files ?? []));
						// Lets the same files be picked again.
						event.target.value = "";
					}}
				/>
			</label>

			{isUploading && (
				<div>
					<p className="flex items-center gap-2 text-sm" role="status">
						<Loader2 className="size-4 animate-spin" aria-hidden="true" />
						{t("uploading", progress)}
					</p>
					<div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
						<div
							className="h-full bg-brand-green transition-[width]"
							style={{ width: `${(progress.done / progress.total) * 100}%` }}
						/>
					</div>
					{video && (
						<p className="mt-2 text-sm break-all text-muted-foreground tabular-nums">
							{t(video.stage, { name: video.name, percent: video.percent })}
						</p>
					)}
				</div>
			)}

			{failures.length > 0 && (
				<div
					role="alert"
					className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800"
				>
					<p className="font-semibold">
						{t("upload_failed", { count: failures.length })}
					</p>
					<ul className="mt-1 max-h-40 list-disc overflow-y-auto pl-5">
						{failures.map(({ file, position, reason }) => (
							<li key={position} className="break-all">
								{file.name}:{" "}
								{t(reason, {
									max: GALLERY_PHOTO_MAX_UPLOAD_MB,
									minutes: GALLERY_VIDEO_MAX_MINUTES,
								})}
							</li>
						))}
					</ul>
					<div className="mt-3 flex gap-2">
						{retryable.length > 0 && (
							<Button
								type="button"
								size="sm"
								onClick={() => {
									setFailures((all) =>
										all.filter(({ reason }) => reason !== "failed"),
									);
									enqueue(retryable);
								}}
							>
								{t("retry")}
							</Button>
						)}
						<Button
							type="button"
							size="sm"
							variant="outline"
							onClick={() => setFailures([])}
						>
							{t("dismiss")}
						</Button>
					</div>
				</div>
			)}
		</div>
	);
}
