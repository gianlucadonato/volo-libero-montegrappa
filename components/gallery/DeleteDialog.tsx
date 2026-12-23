"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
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

/** A delete button that asks first, and stays open if deleting fails. */
export default function DeleteDialog({
	label,
	title,
	description,
	onDelete,
}: {
	label: string;
	title: string;
	description: string;
	onDelete: () => Promise<void>;
}) {
	const t = useTranslations("GalleryAdmin");
	const showActionError = useActionError();
	const [open, setOpen] = useState(false);
	const [isDeleting, setIsDeleting] = useState(false);

	async function handleDelete() {
		setIsDeleting(true);
		try {
			await onDelete();
			setOpen(false);
		} catch (error) {
			showActionError(error, t("delete_error"));
		} finally {
			setIsDeleting(false);
		}
	}

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<Button type="button" variant="outline" size="sm">
					<Trash2 className="mr-2 size-4" aria-hidden="true" />
					{label}
				</Button>
			</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>{title}</DialogTitle>
					<DialogDescription>{description}</DialogDescription>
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
						{label}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
