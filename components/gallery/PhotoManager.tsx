"use client";

import { ArrowLeft, ArrowRight, Star } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { toast } from "sonner";
import {
	deletePhotos,
	reorderPhotos,
	setAlbumCover,
	updatePhotoCaption,
} from "@/actions/gallery/photos";
import DeleteDialog from "@/components/gallery/DeleteDialog";
import PhotoUploader from "@/components/gallery/PhotoUploader";
import VideoBadge from "@/components/gallery/VideoBadge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { useActionError } from "@/hooks/use-action-error";
import { cn } from "@/lib/utils";
import type { AlbumPhoto } from "@/store/gallery";

/** An album's photos and videos for admins: upload, reorder, caption, cover, delete. */
export default function PhotoManager({
	albumId,
	initialPhotos,
	initialCoverId,
}: {
	albumId: string;
	initialPhotos: AlbumPhoto[];
	initialCoverId: string | null;
}) {
	const t = useTranslations("GalleryAdmin");
	const showActionError = useActionError();
	const [photos, setPhotos] = useState(initialPhotos);
	const [coverId, setCoverId] = useState(initialCoverId);
	const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
	const [dragged, setDragged] = useState<string | null>(null);
	const [dropTarget, setDropTarget] = useState<string | null>(null);
	// Saves run one after the other, so the last order is the one that stays.
	const saving = useRef<Promise<unknown>>(Promise.resolve());

	// Without a chosen cover, the first photo is it.
	const shownCover = coverId ?? photos[0]?.id;

	function move(id: string, to: number) {
		const from = photos.findIndex((photo) => photo.id === id);
		if (from < 0 || to < 0 || to >= photos.length || from === to) return;
		const next = [...photos];
		next.splice(to, 0, ...next.splice(from, 1));
		// The same positions the server stores.
		const ordered = next.map((photo, position) => ({ ...photo, position }));
		setPhotos(ordered);
		saving.current = saving.current
			.then(() =>
				reorderPhotos(
					albumId,
					ordered.map((photo) => photo.id),
				),
			)
			.catch((error) => showActionError(error, t("save_error")));
	}

	async function chooseCover(id: string) {
		const previous = coverId;
		setCoverId(id);
		try {
			await setAlbumCover(albumId, id);
		} catch (error) {
			setCoverId(previous);
			showActionError(error, t("save_error"));
		}
	}

	async function saveCaption(photo: AlbumPhoto, value: string) {
		const caption = value.trim() || null;
		if (caption === photo.caption) return;
		try {
			await updatePhotoCaption(photo.id, caption ?? "");
			setPhotos((all) =>
				all.map((item) => (item.id === photo.id ? { ...item, caption } : item)),
			);
		} catch (error) {
			showActionError(error, t("save_error"));
		}
	}

	async function deleteSelected() {
		const ids = [...selected];
		await deletePhotos(albumId, ids);
		setPhotos((all) => all.filter((photo) => !selected.has(photo.id)));
		if (coverId && selected.has(coverId)) setCoverId(null);
		setSelected(new Set());
		toast.success(t("photos_deleted", { count: ids.length }));
	}

	return (
		<section>
			<h2 className="font-heading text-2xl uppercase">{t("photos")}</h2>
			<div className="mt-4">
				<PhotoUploader
					albumId={albumId}
					firstPosition={
						Math.max(-1, ...initialPhotos.map(({ position }) => position)) + 1
					}
					onUploaded={(photo) =>
						setPhotos((all) =>
							[...all, photo].sort((a, b) => a.position - b.position),
						)
					}
				/>
			</div>

			{photos.length === 0 ? (
				<p className="py-12 text-center text-muted-foreground">
					{t("no_photos")}
				</p>
			) : (
				<>
					<div className="sticky top-18 z-10 mt-6 flex min-h-14 flex-wrap items-center justify-between gap-2 bg-background py-2">
						{selected.size === 0 ? (
							<p className="text-sm text-muted-foreground">
								{t("photos_hint")}
							</p>
						) : (
							<>
								<p className="text-sm font-semibold">
									{t("selected", { count: selected.size })}
								</p>
								<div className="flex gap-2">
									<Button
										type="button"
										variant="ghost"
										size="sm"
										onClick={() => setSelected(new Set())}
									>
										{t("cancel")}
									</Button>
									<DeleteDialog
										label={t("delete_selected")}
										title={t("delete_photos_title", { count: selected.size })}
										description={t("delete_photos_description")}
										onDelete={deleteSelected}
									/>
								</div>
							</>
						)}
					</div>

					<ul className="mt-2 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
						{photos.map((photo, i) => (
							<li
								key={photo.id}
								onDragOver={(event) => {
									if (!dragged) return;
									event.preventDefault();
									setDropTarget(photo.id);
								}}
								onDrop={(event) => {
									if (!dragged) return;
									event.preventDefault();
									move(dragged, i);
								}}
								className={cn(
									"rounded-xl",
									dragged === photo.id && "opacity-40",
									dropTarget === photo.id &&
										dragged !== photo.id &&
										"ring-4 ring-brand-lime",
								)}
							>
								<div
									draggable
									onDragStart={(event) => {
										event.dataTransfer.effectAllowed = "move";
										setDragged(photo.id);
									}}
									onDragEnd={() => {
										setDragged(null);
										setDropTarget(null);
									}}
									className="relative aspect-square cursor-grab overflow-hidden rounded-xl bg-muted"
								>
									<Image
										src={photo.thumbUrl}
										alt={photo.caption ?? ""}
										fill
										unoptimized
										draggable={false}
										className="object-cover"
									/>
									{photo.videoUrl && (
										<VideoBadge duration={photo.videoDuration} />
									)}
									{/* The label makes the whole corner a target. */}
									<label
										htmlFor={`select-${photo.id}`}
										className="absolute top-0 left-0 flex size-11 cursor-pointer items-center justify-center"
									>
										<Checkbox
											id={`select-${photo.id}`}
											checked={selected.has(photo.id)}
											onCheckedChange={(checked) =>
												setSelected((all) => {
													const next = new Set(all);
													if (checked) next.add(photo.id);
													else next.delete(photo.id);
													return next;
												})
											}
											aria-label={t("select", { number: i + 1 })}
											className="size-5 bg-white shadow"
										/>
									</label>
									{shownCover === photo.id && (
										<span className="absolute top-2 right-2 rounded-full bg-brand-lime px-2 py-0.5 text-xs font-semibold text-brand-ink">
											{t("cover")}
										</span>
									)}
								</div>
								<div className="mt-1 flex justify-between">
									<Button
										type="button"
										variant="ghost"
										size="icon"
										disabled={i === 0}
										onClick={() => move(photo.id, i - 1)}
										aria-label={t("earlier", { number: i + 1 })}
									>
										<ArrowLeft className="size-4" aria-hidden="true" />
									</Button>
									<Button
										type="button"
										variant="ghost"
										size="icon"
										disabled={shownCover === photo.id}
										onClick={() => chooseCover(photo.id)}
										aria-label={t("set_cover")}
										title={t("set_cover")}
									>
										<Star
											className={cn(
												"size-4",
												shownCover === photo.id && "fill-current",
											)}
											aria-hidden="true"
										/>
									</Button>
									<Button
										type="button"
										variant="ghost"
										size="icon"
										disabled={i === photos.length - 1}
										onClick={() => move(photo.id, i + 1)}
										aria-label={t("later", { number: i + 1 })}
									>
										<ArrowRight className="size-4" aria-hidden="true" />
									</Button>
								</div>
								<Input
									defaultValue={photo.caption ?? ""}
									placeholder={t("caption")}
									aria-label={t("caption")}
									maxLength={280}
									onBlur={(event) => saveCaption(photo, event.target.value)}
									onKeyDown={(event) => {
										if (event.key === "Enter") event.currentTarget.blur();
									}}
								/>
							</li>
						))}
					</ul>
				</>
			)}
		</section>
	);
}
