"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { EuroIcon, ExternalLink, Loader2, X } from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import posthog from "posthog-js";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";
import upsertEvent from "@/actions/upsertEvent";
import EventFileUpload from "@/components/EventFileUpload";
import { Input } from "@/components/extendui/input";
import { FormMessageI18N } from "@/components/forms/form-message-i18n";
import { PlaceAutocomplete } from "@/components/forms/place-autocomplete";
import {
	Form,
	FormControl,
	FormDescription,
	FormField,
	FormItem,
	FormLabel,
} from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import {
	EVENT_COVER_ACCEPTED_TYPES,
	EVENT_COVER_MAX_UPLOAD_MB,
} from "@/config/constants";
import { useActionError } from "@/hooks/use-action-error";
import { uploadEventCoverApi } from "@/lib/api-client";
import { toDayString } from "@/lib/event-calendar";
import { mapsUrl, placeName } from "@/lib/event-format";
import { calendarHref } from "@/lib/events-view";
import type { Event } from "@/prisma/generated/client";
import { EventSchema } from "@/schemas";

// Client-only: Lexical loads the saved HTML in an effect, which can run before
// the placeholder hydrates and makes the server and client markup disagree.
const Editor = dynamic(
	() => import("@/components/blocks/editor-00/editor").then((m) => m.Editor),
	{
		ssr: false,
		loading: () => <div className="h-40 animate-pulse bg-muted/40" />,
	},
);

// The schema coerces price and maxAvailability, so its input type (what the
// fields hold) differs from its output type (what handleSubmit receives).
type FormInput = z.input<typeof EventSchema>;
type FormData = z.output<typeof EventSchema>;

function formatEvent(event: Event): FormData {
	return {
		...event,
		eventDate: event.eventDate
			? new Date(event.eventDate).toISOString().split("T")[0]
			: "",
		optionalDate: event.optionalDate
			? new Date(event.optionalDate).toISOString().split("T")[0]
			: "",
		price: event.price ? Number((event.price || 0) / 100) : undefined,
		information: event.information || "",
		imageUrl: event.imageUrl || undefined,
		startTime: event.startTime || "",
		endTime: event.endTime || "",
		location: event.location || "",
		locationUrl: event.locationUrl || "",
		maxAvailability: event.maxAvailability || undefined,
	};
}

/** A titled card grouping related fields. */
function FormSection({
	title,
	description,
	children,
}: {
	title: string;
	description?: string;
	children: React.ReactNode;
}) {
	return (
		<section className="rounded-3xl border bg-card p-6 shadow-sm md:p-8">
			<h2 className="font-heading text-xl uppercase">{title}</h2>
			{description && (
				<p className="mt-1 text-sm text-muted-foreground">{description}</p>
			)}
			<div className="mt-6 space-y-6">{children}</div>
		</section>
	);
}

/** A switch with its label and hint on the left, as a full-width row. */
function SwitchRow({
	id,
	label,
	description,
	checked,
	onCheckedChange,
}: {
	id: string;
	label: string;
	description: string;
	checked: boolean;
	onCheckedChange: (checked: boolean) => void;
}) {
	return (
		<div className="flex items-start justify-between gap-4 rounded-2xl border p-4">
			<div>
				<label htmlFor={id} className="text-sm font-semibold">
					{label}
				</label>
				<p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
			</div>
			<Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
		</div>
	);
}

const Required = () => (
	<span className="text-red-600" aria-hidden="true">
		{" "}
		*
	</span>
);

export function EventForm({
	event,
	onSubmit,
	defaultDate,
	returnToCalendar = false,
}: {
	event?: Event;
	onSubmit?: () => void;
	/** `yyyy-mm-dd` to prefill a new event with, e.g. the day clicked in the calendar. */
	defaultDate?: string;
	/** Go back to the calendar, on the event's month, after saving. */
	returnToCalendar?: boolean;
}) {
	// Every text field starts as a string: an undefined value would make its
	// input switch from uncontrolled to controlled once filled in.
	const form = useForm<FormInput, unknown, FormData>({
		resolver: zodResolver(EventSchema),
		defaultValues: event
			? formatEvent(event)
			: {
					title: "",
					description: "",
					information: "",
					eventDate: defaultDate ?? "",
					optionalDate: "",
					startTime: "",
					endTime: "",
					location: "",
					locationUrl: "",
					isMemberOnly: false,
				},
	});
	const [isLoading, setIsLoading] = React.useState<boolean>(false);
	const [isUploadingCover, setIsUploadingCover] =
		React.useState<boolean>(false);
	// Not part of EventSchema: a one-off choice made on each save, not stored
	// on the event. On for a new event; off for an edit, where it posts again.
	const [announceOnTelegram, setAnnounceOnTelegram] = React.useState<boolean>(
		!event,
	);
	const t = useTranslations("NewEventPage");
	const showActionError = useActionError();
	const router = useRouter();
	const imageUrl = form.watch("imageUrl");
	const locationUrl = form.watch("locationUrl");
	const busy = isLoading || isUploadingCover;

	async function handleSubmit(data: FormData) {
		setIsLoading(true);
		try {
			const res = await upsertEvent({
				...data,
				id: event?.id,
				announceOnTelegram,
			});
			posthog.capture(event ? "event_updated" : "event_created", {
				event_id: res.id,
				is_member_only: data.isMemberOnly,
				has_cover_image: Boolean(data.imageUrl),
				announced_on_telegram: announceOnTelegram,
			});
			onSubmit?.();
			toast.success("OK!", {
				description: t(event ? "edit_success" : "create_success"),
			});
			const month = toDayString(res.eventDate)?.slice(0, 7);
			return router.push(
				returnToCalendar && month
					? calendarHref("month", month)
					: `/events/${res.id}`,
			);
		} catch (error) {
			showActionError(error, "Errore", t("event_error"));
		} finally {
			setIsLoading(false);
		}
	}

	const onUploadComplete = async (file: File) => {
		setIsUploadingCover(true);
		try {
			const { data, error } = await uploadEventCoverApi(file);
			if (error || !data) throw error;
			form.setValue("imageUrl", data.url, { shouldDirty: true });
		} catch {
			form.setValue("imageUrl", undefined);
			toast.error("Errore", { description: t("cover_upload_error") });
		} finally {
			setIsUploadingCover(false);
		}
	};

	const removeCover = () =>
		form.setValue("imageUrl", undefined, { shouldDirty: true });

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
					{imageUrl ? (
						<div className="flex flex-col items-start gap-3">
							<div className="relative aspect-4/3 w-full max-w-md overflow-hidden rounded-2xl bg-muted">
								<Image
									src={imageUrl}
									alt=""
									fill
									sizes="448px"
									className="object-contain"
									priority
								/>
							</div>
							<button
								type="button"
								onClick={removeCover}
								className="inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors hover:bg-muted"
							>
								<X className="size-4" aria-hidden="true" />
								{t("remove_cover")}
							</button>
						</div>
					) : (
						<EventFileUpload
							multiple={false}
							acceptedFileTypes={EVENT_COVER_ACCEPTED_TYPES}
							maxSizeInMB={EVENT_COVER_MAX_UPLOAD_MB}
							onUploadComplete={onUploadComplete}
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
									{t("event.title")}
									<Required />
								</FormLabel>
								<FormControl>
									<Input placeholder={t("event.title")} {...field} />
								</FormControl>
								<FormMessageI18N name="requiredField" />
							</FormItem>
						)}
					/>
					<FormField
						control={form.control}
						name="description"
						render={({ field }) => (
							<FormItem>
								<FormLabel>
									{t("event.description")}
									<Required />
								</FormLabel>
								<FormControl>
									<div className="overflow-hidden rounded-xl border">
										<Editor
											htmlValue={field.value}
											onHtmlChange={field.onChange}
											className="w-full"
											placeholder={t("event.description")}
										/>
									</div>
								</FormControl>
								<FormMessageI18N name="requiredField" />
							</FormItem>
						)}
					/>
					<FormField
						control={form.control}
						name="information"
						render={({ field }) => (
							<FormItem>
								<FormLabel>{t("event.information")}</FormLabel>
								<FormDescription>{t("information_hint")}</FormDescription>
								<FormControl>
									<div className="overflow-hidden rounded-xl border">
										<Editor
											htmlValue={field.value}
											onHtmlChange={field.onChange}
											className="w-full"
											placeholder={t("event.information")}
										/>
									</div>
								</FormControl>
								<FormMessageI18N />
							</FormItem>
						)}
					/>
				</FormSection>

				<FormSection
					title={t("sections.when")}
					description={t("sections.when_hint")}
				>
					<div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
						<FormField
							control={form.control}
							name="eventDate"
							render={({ field }) => (
								<FormItem>
									<FormLabel>
										{t("event.eventDate")}
										<Required />
									</FormLabel>
									<FormControl>
										<Input type="date" {...field} />
									</FormControl>
									<FormMessageI18N name="requiredField" />
								</FormItem>
							)}
						/>
						<FormField
							control={form.control}
							name="optionalDate"
							render={({ field }) => (
								<FormItem>
									<FormLabel>{t("event.optionalDate")}</FormLabel>
									<FormControl>
										<Input type="date" {...field} />
									</FormControl>
									<FormMessageI18N />
								</FormItem>
							)}
						/>
						<FormField
							control={form.control}
							name="startTime"
							render={({ field }) => (
								<FormItem>
									<FormLabel>{t("event.startTime")}</FormLabel>
									<FormControl>
										{/* Native: hours and minutes edited separately, the phone's
										    picker on mobile; the value is "HH:MM" (24h) as stored. */}
										<Input {...field} type="time" />
									</FormControl>
									<FormMessageI18N />
								</FormItem>
							)}
						/>
						<FormField
							control={form.control}
							name="endTime"
							render={({ field }) => (
								<FormItem>
									<FormLabel>{t("event.endTime")}</FormLabel>
									<FormControl>
										<Input {...field} type="time" />
									</FormControl>
									<FormMessageI18N />
								</FormItem>
							)}
						/>
					</div>
				</FormSection>

				<FormSection
					title={t("sections.where")}
					description={t("sections.where_hint")}
				>
					<FormField
						control={form.control}
						name="location"
						render={({ field }) => (
							<FormItem>
								<FormLabel>{t("event.location")}</FormLabel>
								<FormControl>
									<PlaceAutocomplete
										ref={field.ref}
										name={field.name}
										value={field.value ?? ""}
										onBlur={field.onBlur}
										placeholder={t("location_placeholder")}
										onChange={(value) => {
											field.onChange(value);
											// Typed by hand: the directions search for the text. A pick
											// below replaces this with the place's coordinates.
											form.setValue("locationUrl", mapsUrl(value));
										}}
										onSelect={(place) => {
											field.onChange(placeName(place));
											form.setValue("locationUrl", mapsUrl(place));
										}}
									/>
								</FormControl>
								<FormDescription>{t("location_hint")}</FormDescription>
								{locationUrl && (
									<a
										href={locationUrl}
										target="_blank"
										rel="noopener noreferrer"
										className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-brand-navy underline-offset-4 hover:underline"
									>
										<ExternalLink className="size-4" aria-hidden="true" />
										{t("check_on_map")}
									</a>
								)}
								<FormMessageI18N />
							</FormItem>
						)}
					/>
				</FormSection>

				<FormSection
					title={t("sections.participation")}
					description={t("sections.participation_hint")}
				>
					<div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
						<FormField
							control={form.control}
							name="price"
							render={({ field }) => (
								<FormItem>
									<FormLabel>{t("event.price")}</FormLabel>
									<FormControl>
										<Input
											type="number"
											inputMode="decimal"
											min={0}
											step="0.01"
											placeholder="0"
											{...field}
											value={field.value ?? ""}
										>
											<Input.Group>
												<Input.RightIcon>
													<EuroIcon />
												</Input.RightIcon>
											</Input.Group>
										</Input>
									</FormControl>
									<FormMessageI18N />
								</FormItem>
							)}
						/>
						<FormField
							control={form.control}
							name="maxAvailability"
							render={({ field }) => (
								<FormItem>
									<FormLabel>{t("event.maxAvailability")}</FormLabel>
									<FormControl>
										<Input
											type="number"
											inputMode="numeric"
											min={1}
											placeholder="—"
											{...field}
											value={field.value ?? ""}
										/>
									</FormControl>
									<FormMessageI18N />
								</FormItem>
							)}
						/>
					</div>
					<FormField
						control={form.control}
						name="isMemberOnly"
						render={({ field }) => (
							<FormItem>
								<SwitchRow
									id="isMemberOnly"
									label={t("event.isMemberOnly")}
									description={t("isMemberOnly_hint")}
									checked={Boolean(field.value)}
									onCheckedChange={field.onChange}
								/>
								<FormMessageI18N />
							</FormItem>
						)}
					/>
					<SwitchRow
						id="announceOnTelegram"
						label={t(
							event
								? "event.announceOnTelegram_again"
								: "event.announceOnTelegram",
						)}
						description={t(
							event
								? "announceOnTelegram_again_hint"
								: "announceOnTelegram_hint",
						)}
						checked={announceOnTelegram}
						onCheckedChange={setAnnounceOnTelegram}
					/>
				</FormSection>

				{/* Stays in view while scrolling a long form. */}
				<div className="sticky bottom-0 z-10 -mx-4 border-t bg-background/90 px-4 py-4 backdrop-blur md:mx-0 md:rounded-2xl md:border md:px-6">
					<div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
						<p className="text-center text-xs text-muted-foreground sm:text-left">
							{t("required_hint")}
						</p>
						<div className="flex flex-col-reverse gap-3 sm:flex-row">
							<Link
								href={event ? `/events/${event.id}` : "/events"}
								className="inline-flex h-11 items-center justify-center rounded-full border px-6 font-semibold transition-colors hover:bg-muted"
							>
								{t("cancel")}
							</Link>
							<button
								type="submit"
								disabled={busy}
								className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand-navy px-6 font-bold text-white transition-colors hover:bg-brand-ink focus-visible:ring-4 focus-visible:ring-brand-navy/40 focus-visible:outline-none disabled:opacity-60"
							>
								{busy && <Loader2 className="size-4 animate-spin" />}
								{event ? t("save_changes") : t("create_event")}
							</button>
						</div>
					</div>
				</div>
			</form>
		</Form>
	);
}
