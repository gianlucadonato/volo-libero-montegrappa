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
	caption: true,
	position: true,
} satisfies Prisma.PhotoSelect;

/** Newest first; albums without a date go last. */
export async function listAlbums({ includeDrafts = false } = {}) {
	const albums = await prisma.album.findMany({
		where: visibleAlbumWhere(includeDrafts),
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
		orderBy: [
			{ date: { sort: "desc", nulls: "last" } },
			{ createdAt: "desc" },
			{ id: "desc" },
		],
	});
	return albums.map(({ cover, photos, _count, ...album }) => ({
		...album,
		coverUrl: (cover ?? photos[0])?.thumbUrl ?? null,
		photoCount: _count.photos,
	}));
}

export type AlbumListItem = Awaited<ReturnType<typeof listAlbums>>[number];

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
