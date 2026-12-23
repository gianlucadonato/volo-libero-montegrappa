"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";
import upsertAlbum from "@/actions/gallery/upsertAlbum";
import { Input } from "@/components/extendui/input";
import { FormMessageI18N } from "@/components/forms/form-message-i18n";
import { Button } from "@/components/ui/button";
import {
	Form,
	FormControl,
	FormDescription,
	FormField,
	FormItem,
	FormLabel,
} from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useActionError } from "@/hooks/use-action-error";
import { AlbumSchema } from "@/schemas";
import type { AlbumDetails } from "@/store/gallery";

type FormData = z.input<typeof AlbumSchema>;

export function AlbumForm({
	album,
}: {
	album?: Pick<AlbumDetails, "id" | "title" | "description" | "date" | "draft">;
}) {
	const t = useTranslations("GalleryAdmin");
	const showActionError = useActionError();
	const router = useRouter();
	const form = useForm<FormData>({
		resolver: zodResolver(AlbumSchema),
		defaultValues: {
			title: album?.title ?? "",
			description: album?.description ?? "",
			date: album?.date?.toISOString().split("T")[0] ?? "",
			draft: album?.draft ?? true,
		},
	});
	const { isSubmitting } = form.formState;

	async function handleSubmit(data: FormData) {
		try {
			const { slug } = await upsertAlbum({ ...data, id: album?.id });
			toast.success(t(album ? "saved" : "created"));
			if (album) router.refresh();
			else router.push(`/foto/${slug}/edit`);
		} catch (error) {
			showActionError(error, t("save_error"));
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
				<FormField
					control={form.control}
					name="title"
					render={({ field }) => (
						<FormItem>
							<FormLabel>{t("title")} (*)</FormLabel>
							<FormControl>
								<Input {...field} />
							</FormControl>
							<FormMessageI18N />
						</FormItem>
					)}
				/>
				<FormField
					control={form.control}
					name="description"
					render={({ field }) => (
						<FormItem>
							<FormLabel>{t("description")}</FormLabel>
							<FormControl>
								<Textarea rows={3} {...field} />
							</FormControl>
							<FormDescription>{t("description_hint")}</FormDescription>
							<FormMessageI18N />
						</FormItem>
					)}
				/>
				<div className="grid grid-cols-1 gap-6 md:grid-cols-2">
					<FormField
						control={form.control}
						name="date"
						render={({ field }) => (
							<FormItem>
								<FormLabel>{t("date")}</FormLabel>
								<FormControl>
									<Input type="date" {...field} />
								</FormControl>
								<FormDescription>{t("date_hint")}</FormDescription>
								<FormMessageI18N />
							</FormItem>
						)}
					/>
					<FormField
						control={form.control}
						name="draft"
						render={({ field }) => (
							<FormItem>
								<FormLabel htmlFor="draft">{t("draft")}</FormLabel>
								<FormControl>
									<div>
										<Switch
											id="draft"
											checked={field.value}
											onCheckedChange={field.onChange}
										/>
									</div>
								</FormControl>
								<FormDescription>{t("draft_hint")}</FormDescription>
							</FormItem>
						)}
					/>
				</div>
				{!album && (
					<p className="text-sm text-muted-foreground">{t("create_hint")}</p>
				)}
				<Button type="submit" disabled={isSubmitting}>
					{isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
					{t(album ? "save" : "create")}
				</Button>
			</form>
		</Form>
	);
}
