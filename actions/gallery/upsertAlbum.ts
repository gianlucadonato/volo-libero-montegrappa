"use server";

import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { slugify } from "@/lib/slug";
import { AlbumSchema } from "@/schemas";
import { uniqueAlbumSlug } from "@/store/gallery";

export default async function upsertAlbum(
	input: z.input<typeof AlbumSchema> & { id?: string },
) {
	const user = await getSessionUser();
	if (user?.role !== "ADMIN") throw new Error("Unauthorized");

	const data = AlbumSchema.parse(input);
	const fields = {
		title: data.title,
		// Explicit nulls: Prisma skips undefined, so a cleared field would stay.
		description: data.description || null,
		date: data.date ? new Date(data.date) : null,
		draft: data.draft,
	};
	// The slug is fixed at creation, so shared links keep working.
	const album = input.id
		? await prisma.album.update({
				where: { id: input.id, deletedAt: null },
				data: fields,
			})
		: await prisma.album.create({
				data: {
					...fields,
					slug: await uniqueAlbumSlug(slugify(data.title) || "album"),
					createdBy: user.id,
				},
			});

	logger.info(
		{ albumId: album.id, draft: album.draft, adminId: user.id },
		input.id ? "gallery: album updated" : "gallery: album created",
	);
	revalidatePath("/foto", "layout");
	return { id: album.id, slug: album.slug };
}
