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
			cover: { select: { url: true } },
			photos: { select: { url: true }, orderBy: photoOrder, take: 1 },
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
		coverUrl: (cover ?? photos[0])?.url ?? null,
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
			cover: { select: { url: true } },
			photos: {
				select: {
					id: true,
					url: true,
					thumbUrl: true,
					width: true,
					height: true,
					caption: true,
				},
				orderBy: photoOrder,
			},
		},
	});
	if (!album) return null;
	const { cover, ...rest } = album;
	return { ...rest, coverUrl: (cover ?? album.photos[0])?.url ?? null };
}

export type AlbumPhoto = NonNullable<
	Awaited<ReturnType<typeof getAlbumBySlug>>
>["photos"][number];
