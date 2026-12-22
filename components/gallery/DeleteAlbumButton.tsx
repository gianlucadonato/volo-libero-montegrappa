"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import deleteAlbum from "@/actions/gallery/deleteAlbum";
import DeleteDialog from "@/components/gallery/DeleteDialog";

export default function DeleteAlbumButton({ id }: { id: string }) {
	const t = useTranslations("GalleryAdmin");
	const router = useRouter();

	return (
		<DeleteDialog
			label={t("delete_album")}
			title={t("delete_album_title")}
			description={t("delete_album_description")}
			onDelete={async () => {
				await deleteAlbum(id);
				toast.success(t("delete_album_success"));
				router.push("/foto");
			}}
		/>
	);
}
