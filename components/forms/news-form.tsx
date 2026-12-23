"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import posthog from "posthog-js";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";
import upsertNews from "@/actions/news/upsertNews";
import EventFileUpload from "@/components/EventFileUpload";
import { Input } from "@/components/extendui/input";
import {
	CoverPreview,
	FormSaveBar,
	FormSection,
	Required,
	SwitchRow,
} from "@/components/forms/form-layout";
import { FormMessageI18N } from "@/components/forms/form-message-i18n";
import Spinner from "@/components/Spinner";
import {
	Form,
	FormControl,
	FormDescription,
	FormField,
	FormItem,
	FormLabel,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import {
	EVENT_COVER_ACCEPTED_TYPES,
	EVENT_COVER_MAX_UPLOAD_MB,
} from "@/config/constants";
import { useActionError } from "@/hooks/use-action-error";
import { uploadNewsImageApi } from "@/lib/api-client";
import type { NewsPartialBlock } from "@/lib/news-schema";
import type { News } from "@/prisma/generated/client";
import { NewsSchema } from "@/schemas";

// BlockNote touches the DOM as soon as it is imported.
const RichTextEditor = dynamic(() => import("@/components/RichTextEditor"), {
	ssr: false,
	loading: () => (
		<div className="flex min-h-80 items-center justify-center">
			<Spinner />
		</div>
	),
});

type FormData = z.input<typeof NewsSchema>;

const today = () => new Date().toISOString().split("T")[0];

function formatNews(news: News): FormData {
	return {
		title: news.title,
		excerpt: news.excerpt ?? "",
		coverUrl: news.coverUrl ?? undefined,
		content: news.content as FormData["content"],
		publishedAt: news.publishedAt.toISOString().split("T")[0],
		draft: news.draft,
	};
}

export function NewsForm({ news }: { news?: News }) {
	const form = useForm<FormData>({
		resolver: zodResolver(NewsSchema),
		defaultValues: news
			? formatNews(news)
			: {
					title: "",
					excerpt: "",
					content: [],
					publishedAt: today(),
					draft: false,
				},
	});
	const [isLoading, setIsLoading] = React.useState(false);
	const [isUploadingCover, setIsUploadingCover] = React.useState(false);
	// On by default only for a new news: an edit is usually a fix. Turning it
	// on for a news already posted posts it again.
	const [announceOnTelegram, setAnnounceOnTelegram] = React.useState(!news);
	const coverUrl = form.watch("coverUrl");
	const isDraft = form.watch("draft");
	const t = useTranslations("NewNewsPage");
	const showActionError = useActionError();
	const locale = useLocale();
	const announcedOn =
		news?.announcedAt &&
		new Intl.DateTimeFormat(locale, {
			dateStyle: "long",
			timeStyle: "short",
			timeZone: "Europe/Rome",
		}).format(news.announcedAt);
	const router = useRouter();

	async function handleSubmit(data: FormData) {
		setIsLoading(true);
		try {
			const announce = !data.draft && announceOnTelegram;
			const res = await upsertNews({
				...data,
				id: news?.id,
				announceOnTelegram: announce,
			});
			posthog.capture(news ? "news_updated" : "news_created", {
				news_id: res.id,
				is_draft: data.draft,
				has_cover_image: Boolean(data.coverUrl),
				announced_on_telegram: announce,
			});
			toast.success("OK!", {
				description: t(news ? "edit_success" : "create_success"),
			});
			router.push(`/news/${res.slug}`);
		} catch (error) {
			showActionError(error, "Errore", t("news_error"));
		} finally {
			setIsLoading(false);
		}
	}

	async function onCoverUpload(file: File) {
		setIsUploadingCover(true);
		try {
			const { data, error } = await uploadNewsImageApi(file);
			if (error || !data) throw error;
			form.setValue("coverUrl", data.url);
		} catch {
			form.setValue("coverUrl", undefined);
			toast.error("Errore", { description: t("image_upload_error") });
		} finally {
			setIsUploadingCover(false);
		}
	}

	const busy = isLoading || isUploadingCover;

	const removeCover = () => form.setValue("coverUrl", undefined);

	const submitLabel = () => {
		if (news) return t("edit_news");
		return isDraft ? t("save_draft") : t("create_news");
	};

	return (
		<Form {...form}>
			<form
				onSubmit={form.handleSubmit(handleSubmit)}
				className="space-y-6"
				noValidate
			>
				<FormSection
					title={t("sections.cover")}
					description={t("sections.cover_hint")}
				>
					{coverUrl ? (
						<CoverPreview
							src={coverUrl}
							removeLabel={t("news.remove_cover")}
							onRemove={removeCover}
						/>
					) : (
						<EventFileUpload
							multiple={false}
							acceptedFileTypes={EVENT_COVER_ACCEPTED_TYPES}
							maxSizeInMB={EVENT_COVER_MAX_UPLOAD_MB}
							onUploadComplete={onCoverUpload}
							onDelete={removeCover}
						/>
					)}
				</FormSection>

				<FormSection
					title={t("sections.details")}
					description={t("sections.details_hint")}
				>
					<FormField
						control={form.control}
						name="title"
						render={({ field }) => (
							<FormItem>
								<FormLabel>
									{t("news.title")}
									<Required />
								</FormLabel>
								<FormControl>
									<Input
										placeholder={t("news.title")}
										maxLength={160}
										{...field}
									/>
								</FormControl>
								<FormMessageI18N name="requiredField" />
							</FormItem>
						)}
					/>
					<FormField
						control={form.control}
						name="excerpt"
						render={({ field }) => (
							<FormItem>
								<FormLabel>{t("news.excerpt")}</FormLabel>
								<FormControl>
									<Textarea
										rows={3}
										maxLength={280}
										placeholder={t("news.excerpt_placeholder")}
										{...field}
									/>
								</FormControl>
								<FormMessageI18N />
							</FormItem>
						)}
					/>
				</FormSection>

				<FormSection
					title={t("news.content")}
					description={t("news.content_hint")}
				>
					<FormField
						control={form.control}
						name="content"
						render={({ field }) => (
							<FormItem>
								{/* No overflow-hidden: it would cut off the editor's menus. */}
								<div className="rounded-xl border">
									<RichTextEditor
										initialContent={field.value as NewsPartialBlock[]}
										onChange={field.onChange}
										onUploadError={() =>
											toast.error("Errore", {
												description: t("image_upload_error"),
											})
										}
									/>
								</div>
								<FormMessageI18N />
							</FormItem>
						)}
					/>
				</FormSection>

				<FormSection
					title={t("sections.publishing")}
					description={t("sections.publishing_hint")}
				>
					<FormField
						control={form.control}
						name="publishedAt"
						render={({ field }) => (
							<FormItem className="sm:max-w-xs">
								<FormLabel>
									{t("news.publishedAt")}
									<Required />
								</FormLabel>
								<FormControl>
									<Input type="date" {...field} />
								</FormControl>
								<FormDescription>{t("news.publishedAt_hint")}</FormDescription>
								<FormMessageI18N name="requiredField" />
							</FormItem>
						)}
					/>
					<FormField
						control={form.control}
						name="draft"
						render={({ field }) => (
							<SwitchRow
								id="draft"
								label={t("news.draft")}
								description={t("news.draft_hint")}
								checked={field.value}
								onCheckedChange={field.onChange}
							/>
						)}
					/>
					<SwitchRow
						id="announceOnTelegram"
						label={t(
							announcedOn
								? "news.announceOnTelegram_again"
								: "news.announceOnTelegram",
						)}
						description={
							announcedOn
								? t("news.announceOnTelegram_again_hint", {
										date: announcedOn,
									})
								: t("news.announceOnTelegram_hint")
						}
						checked={announceOnTelegram && !isDraft}
						disabled={isDraft}
						onCheckedChange={setAnnounceOnTelegram}
					/>
				</FormSection>

				<FormSaveBar
					hint={t("required_hint")}
					cancelHref={news ? `/news/${news.slug}` : "/news"}
					cancelLabel={t("cancel")}
					submitLabel={submitLabel()}
					busy={busy}
				/>
			</form>
		</Form>
	);
}
