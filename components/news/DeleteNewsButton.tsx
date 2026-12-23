"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import posthog from "posthog-js";
import { useState } from "react";
import { toast } from "sonner";
import deleteNews from "@/actions/news/deleteNews";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { useActionError } from "@/hooks/use-action-error";

export default function DeleteNewsButton({
	id,
	className,
}: {
	id: string;
	className?: string;
}) {
	const t = useTranslations("NewsPage");
	const showActionError = useActionError();
	const router = useRouter();
	const [isDeleting, setIsDeleting] = useState(false);

	async function handleDelete() {
		setIsDeleting(true);
		try {
			await deleteNews(id);
			posthog.capture("news_deleted", { news_id: id });
			toast.success("OK!", { description: t("delete_success") });
			router.push("/news");
		} catch (error) {
			showActionError(error, "Errore", t("delete_error"));
			setIsDeleting(false);
		}
	}

	return (
		<Dialog>
			<DialogTrigger asChild>
				<Button variant="outline" className={className}>
					<Trash2 className="size-4" aria-hidden="true" />
					{t("delete_news")}
				</Button>
			</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>{t("delete_confirm_title")}</DialogTitle>
					<DialogDescription>
						{t("delete_confirm_description")}
					</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<DialogClose asChild>
						<Button variant="outline">{t("cancel")}</Button>
					</DialogClose>
					<Button
						variant="destructive"
						onClick={handleDelete}
						disabled={isDeleting}
					>
						{isDeleting && <Loader2 className="mr-2 size-4 animate-spin" />}
						{t("delete_news")}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
