"use server";

import { revalidatePath } from "next/cache";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";

/** Soft-deletes a news: it disappears from the site but its row is kept. */
export default async function deleteNews(id: string) {
	const user = await getSessionUser();
	if (!user || user.role !== "ADMIN") {
		throw new Error("Unauthorized");
	}

	const news = await prisma.news.update({
		where: { id },
		data: { deletedAt: new Date() },
	});

	logger.info(
		{ newsId: news.id, slug: news.slug, adminId: user.id },
		"news: news deleted",
	);

	revalidatePath("/news");
	revalidatePath(`/news/${news.slug}`);
	revalidatePath("/");
}
