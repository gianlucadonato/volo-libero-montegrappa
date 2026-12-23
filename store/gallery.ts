import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/prisma/generated/client";

/** Visitors see published albums; admins also see the drafts. */
const visibleAlbumWhere = (includeDrafts: boolean): Prisma.AlbumWhereInput => ({
	deletedAt: null,
	...(includeDrafts ? {} : { draft: false }),
});

/** The id breaks ties, so the order is always the same. */
const photoOrder = [
	{ position: "asc" },
	{ id: "asc" },
] satisfies Prisma.PhotoOrderByWithRelationInput[];

export const photoSelect = {
	id: true,
	url: true,
	thumbUrl: true,
	width: true,
	height: true,
	videoUrl: true,
	videoDuration: true,
	caption: true,
	position: true,
} satisfies Prisma.PhotoSelect;

/** Newest first; albums without a date go last. */
const albumOrder = [
	{ date: { sort: "desc", nulls: "last" } },
	{ createdAt: "desc" },
	{ id: "desc" },
] satisfies Prisma.AlbumOrderByWithRelationInput[];

export async function listAlbums({ includeDrafts = false } = {}) {
	const where = visibleAlbumWhere(includeDrafts);
	const albums = await prisma.album.findMany({
		where,
		select: {
			id: true,
			slug: true,
			title: true,
			date: true,
			draft: true,
			cover: { select: { thumbUrl: true } },
			photos: { select: { thumbUrl: true }, orderBy: photoOrder, take: 1 },
			_count: { select: { photos: true } },
		},
		orderBy: albumOrder,
	});
	const videos = await prisma.photo.groupBy({
		by: ["albumId"],
		where: { videoUrl: { not: null }, album: where },
		_count: true,
	});
	const videoCounts = new Map(
		videos.map(({ albumId, _count }) => [albumId, _count]),
	);
	return albums.map(({ cover, photos, _count, ...album }) => {
		const videoCount = videoCounts.get(album.id) ?? 0;
		return {
			...album,
			coverUrl: (cover ?? photos[0])?.thumbUrl ?? null,
			photoCount: _count.photos - videoCount,
			videoCount,
		};
	});
}

export type AlbumListItem = Awaited<ReturnType<typeof listAlbums>>[number];

const TEASER_PHOTOS = 8;

/**
 * Photos for the home page, from published albums only. One from each album,
 * newest album first and starting with its cover, then a second one from each,
 * and so on, so a big album does not take all the places.
 */
export async function listTeaserPhotos() {
	const select = { id: true, thumbUrl: true } satisfies Prisma.PhotoSelect;
	const albums = await prisma.album.findMany({
		where: { ...visibleAlbumWhere(false), photos: { some: {} } },
		select: {
			slug: true,
			title: true,
			cover: { select },
			photos: { select, orderBy: photoOrder, take: TEASER_PHOTOS },
		},
		orderBy: albumOrder,
		take: TEASER_PHOTOS,
	});
	const queues = albums.map(({ cover, photos, ...album }) =>
		[
			...(cover ? [cover] : []),
			...photos.filter((photo) => photo.id !== cover?.id),
		].map((photo) => ({ ...photo, album })),
	);
	return Array.from({ length: TEASER_PHOTOS }, (_, round) =>
		queues.flatMap((queue) => queue.slice(round, round + 1)),
	)
		.flat()
		.slice(0, TEASER_PHOTOS);
}

export async function getAlbumBySlug(
	slug: string,
	{ includeDrafts = false } = {},
) {
	const album = await prisma.album.findFirst({
		where: { ...visibleAlbumWhere(includeDrafts), slug },
		select: {
			id: true,
			slug: true,
			title: true,
			description: true,
			date: true,
			draft: true,
			coverPhotoId: true,
			cover: { select: { url: true } },
			photos: {
				select: photoSelect,
				orderBy: photoOrder,
			},
		},
	});
	if (!album) return null;
	const { cover, ...rest } = album;
	return { ...rest, coverUrl: (cover ?? album.photos[0])?.url ?? null };
}

export type AlbumPhoto = Prisma.PhotoGetPayload<{
	select: typeof photoSelect;
}>;

export type AlbumDetails = NonNullable<
	Awaited<ReturnType<typeof getAlbumBySlug>>
>;

/** Slugs that would collide with the admin routes under /foto. */
const RESERVED_SLUGS = ["new"];

/**
 * The first free slug for `base`: the base itself, then base-2, base-3, ….
 * Deleted albums keep their slug, so an old link never opens another album.
 */
export async function uniqueAlbumSlug(base: string): Promise<string> {
	const taken = await prisma.album.findMany({
		where: { slug: { startsWith: base } },
		select: { slug: true },
	});
	const slugs = new Set([...RESERVED_SLUGS, ...taken.map(({ slug }) => slug)]);
	if (!slugs.has(base)) return base;
	let suffix = 2;
	while (slugs.has(`${base}-${suffix}`)) suffix += 1;
	return `${base}-${suffix}`;
}
