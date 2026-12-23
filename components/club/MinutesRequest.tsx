"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Loader2, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import posthog from "posthog-js";
import { useContext, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import {
	getMinutesRequestAccess,
	requestMinutes,
} from "@/actions/requestMinutes";
import { FormMessageI18N } from "@/components/forms/form-message-i18n";
import { ModalContext } from "@/components/modals/providers";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { useActionError } from "@/hooks/use-action-error";
import { authClient } from "@/lib/auth-client";
import { todayInRome } from "@/lib/italian-date";
import { MinutesRequestSchema } from "@/schemas";

// Signing in reloads the page (it goes through /verify-email or Google), so what
// the visitor was doing is kept in the tab's session storage. It expires, so an
// abandoned attempt does not open the form on some later visit.
const RESUME_KEY = "minutes-request-resume";
const RESUME_WITHIN_MS = 15 * 60 * 1000;

function rememberToResume() {
	try {
		sessionStorage.setItem(RESUME_KEY, String(Date.now()));
	} catch {
		// Storage blocked: they press the button again after signing in.
	}
}

function shouldResume() {
	try {
		const startedAt = Number(sessionStorage.getItem(RESUME_KEY));
		return Date.now() - startedAt < RESUME_WITHIN_MS;
	} catch {
		return false;
	}
}

function forgetResume() {
	try {
		sessionStorage.removeItem(RESUME_KEY);
	} catch {
		// Nothing was stored either.
	}
}

type Member = { name: string; email: string };

/**
 * The button that lets a member ask the secretary for the minutes of a
 * meeting. Logged-out visitors get the sign-in modal and then carry on from
 * where they were; non-members are told why they can't.
 */
export default function MinutesRequest({ className }: { className?: string }) {
	const t = useTranslations("ClubPage.documents.minutes");
	const showActionError = useActionError();
	const { setShowSignInModal } = useContext(ModalContext);
	const { data: session } = authClient.useSession();
	const [checking, setChecking] = useState(false);
	const [open, setOpen] = useState(false);
	// null while open: signed in, but not a member.
	const [member, setMember] = useState<Member | null>(null);

	const start = async () => {
		setChecking(true);
		try {
			const access = await getMinutesRequestAccess();
			if (access.status === "unauthorized") {
				rememberToResume();
				setShowSignInModal(true);
				return;
			}
			setMember(access.status === "ok" ? access : null);
			setOpen(true);
		} catch (error) {
			showActionError(error, t("error"));
		} finally {
			setChecking(false);
		}
	};

	// Only here, not when the form opens: the session arrives a moment before the
	// page reloads, so it can open once and be lost to the reload.
	const close = () => {
		forgetResume();
		setOpen(false);
	};

	const userId = session?.user?.id;
	// biome-ignore lint/correctness/useExhaustiveDependencies: only signing in should resume.
	useEffect(() => {
		if (userId && shouldResume()) start();
	}, [userId]);

	return (
		<>
			<button
				type="button"
				onClick={start}
				disabled={checking}
				className={className}
			>
				{t("cta")}
				{checking ? (
					<Loader2 className="size-5 animate-spin" aria-hidden="true" />
				) : (
					<ArrowRight
						className="size-5 transition-transform motion-safe:group-hover:translate-x-1"
						aria-hidden="true"
					/>
				)}
			</button>
			<Modal
				showModal={open}
				setShowModal={setOpen}
				onClose={forgetResume}
				className="md:max-w-lg"
			>
				<div className="max-h-[85dvh] overflow-y-auto p-6">
					{member ? (
						<MinutesRequestForm
							member={member}
							onDone={close}
							onNotMember={() => setMember(null)}
						/>
					) : (
						<div role="alert">
							<DialogTitle className="flex items-center gap-2 pr-8 text-lg">
								<TriangleAlert
									className="size-5 text-destructive"
									aria-hidden="true"
								/>
								{t("members_only_title")}
							</DialogTitle>
							<DialogDescription className="mt-3">
								{t("members_only")}
							</DialogDescription>
							<div className="mt-6 flex justify-end gap-2">
								<Button variant="outline" onClick={close}>
									{t("close")}
								</Button>
								<Link
									href="/membership"
									onClick={close}
									className={buttonVariants()}
								>
									{t("join")}
								</Link>
							</div>
						</div>
					)}
				</div>
			</Modal>
		</>
	);
}

function MinutesRequestForm({
	member,
	onDone,
	onNotMember,
}: {
	member: Member;
	onDone: () => void;
	onNotMember: () => void;
}) {
	const t = useTranslations("ClubPage.documents.minutes");
	const showActionError = useActionError();
	const form = useForm<z.infer<typeof MinutesRequestSchema>>({
		resolver: zodResolver(MinutesRequestSchema),
		defaultValues: { meetingDate: "", notes: "", privacyPolicy: false },
	});
	const { isSubmitting } = form.formState;

	const onSubmit = form.handleSubmit(async (data) => {
		try {
			const { status } = await requestMinutes(data);
			if (status === "success") {
				posthog.capture("minutes_requested");
				toast.success(t("success"));
				onDone();
			} else if (status === "not_member") {
				onNotMember();
			} else {
				toast.error(t("error"));
			}
		} catch (error) {
			showActionError(error, t("error"));
		}
	});

	return (
		<Form {...form}>
			<form onSubmit={onSubmit} className="space-y-5">
				<div>
					<DialogTitle className="pr-8 text-lg">{t("form_title")}</DialogTitle>
					<DialogDescription className="mt-2">
						{t.rich("form_description", {
							name: member.name,
							email: member.email,
							strong: (chunks) => (
								<strong className="break-words text-foreground">
									{chunks}
								</strong>
							),
						})}
					</DialogDescription>
				</div>
				<FormField
					control={form.control}
					name="meetingDate"
					render={({ field }) => (
						<FormItem>
							<FormLabel>{t("date")} *</FormLabel>
							<FormControl>
								<Input type="date" max={todayInRome()} {...field} />
							</FormControl>
							<FormMessageI18N name="meetingDate" />
						</FormItem>
					)}
				/>
				<FormField
					control={form.control}
					name="notes"
					render={({ field }) => (
						<FormItem>
							<FormLabel>{t("notes")}</FormLabel>
							<FormControl>
								<Textarea rows={4} maxLength={2000} {...field} />
							</FormControl>
							<FormMessageI18N />
						</FormItem>
					)}
				/>
				<FormField
					control={form.control}
					name="privacyPolicy"
					render={({ field }) => (
						<FormItem>
							<div className="flex items-start gap-2">
								<FormControl>
									<Checkbox
										checked={field.value}
										onCheckedChange={(value) => field.onChange(value === true)}
									/>
								</FormControl>
								<FormLabel className="block text-sm leading-snug font-normal">
									{t.rich("privacy", {
										link: (chunks) => (
											<a
												href="/privacy-policy"
												target="_blank"
												rel="noopener"
												className="underline"
											>
												{chunks}
											</a>
										),
									})}{" "}
									*
								</FormLabel>
							</div>
							<FormMessageI18N name="privacyPolicy" />
						</FormItem>
					)}
				/>
				<div className="flex justify-end gap-2">
					<Button type="button" variant="outline" onClick={onDone}>
						{t("cancel")}
					</Button>
					<Button type="submit" disabled={isSubmitting}>
						{isSubmitting && <Loader2 className="size-4 animate-spin" />}
						{t("submit")}
					</Button>
				</div>
			</form>
		</Form>
	);
}
