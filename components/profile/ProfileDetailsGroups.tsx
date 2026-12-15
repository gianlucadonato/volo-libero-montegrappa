"use client";

import {
	AlertTriangle,
	CheckCircle2,
	Home,
	IdCard,
	type LucideIcon,
	Mail,
	Wind,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { formatItalianDate } from "@/lib/italian-date";
import { cn } from "@/lib/utils";
import type { User } from "@/prisma/generated/client";

/** Days before expiry from which the medical certificate is flagged. */
const EXPIRING_DAYS = 30;

type MedicalStatus = "valid" | "expiring" | "expired";

function medicalStatus(validUntil: Date, now = new Date()): MedicalStatus {
	// The date is the last valid day (stored at midnight UTC): it counts whole.
	const lastDay = new Date(validUntil);
	lastDay.setUTCHours(23, 59, 59, 999);
	if (lastDay < now) return "expired";
	const soon = new Date(now);
	soon.setDate(soon.getDate() + EXPIRING_DAYS);
	return lastDay < soon ? "expiring" : "valid";
}

const MEDICAL_BADGE: Record<
	MedicalStatus,
	{ icon: LucideIcon; className: string }
> = {
	valid: {
		icon: CheckCircle2,
		className: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
	},
	expiring: {
		icon: AlertTriangle,
		className: "bg-amber-50 text-amber-900 ring-amber-600/25",
	},
	expired: {
		icon: AlertTriangle,
		className: "bg-red-50 text-red-800 ring-red-600/20",
	},
};

/**
 * The user's details, grouped the way people look for them (how to reach
 * them, who they are, where they live, their pilot papers) instead of one
 * long list. Empty fields say so rather than leaving a blank, so it is clear
 * what is still missing.
 */
export function ProfileDetailsGroups({ user }: { user: User }) {
	const t = useTranslations("ProfileDetails");
	const tv = useTranslations("ProfileView");

	const sport =
		user.sport &&
		["paragliding", "hang_gliding", "paramotor"].includes(user.sport)
			? t(user.sport)
			: user.sport;

	const medical = user.medicalExamValidUntil
		? medicalStatus(user.medicalExamValidUntil)
		: null;
	const MedicalIcon = medical ? MEDICAL_BADGE[medical].icon : null;

	return (
		<div className="space-y-5">
			<Group icon={Mail} title={tv("sections.contact")}>
				<Field label={t("email")} value={user.email} />
				<Field label={t("phone")} value={user.phone} />
			</Group>

			<Group icon={IdCard} title={tv("sections.personal")}>
				<Field label={t("first_name")} value={user.firstName} />
				<Field label={t("last_name")} value={user.lastName} />
				<Field
					label={t("fiscal_code")}
					value={user.fiscalCode}
					className="font-mono tracking-wide"
				/>
				<Field
					label={t("date_of_birth")}
					value={formatItalianDate(user.birthDate)}
				/>
				<Field label={t("place_of_birth")} value={user.placeOfBirth} />
				<Field label={t("size")} value={user.size} />
			</Group>

			<Group icon={Home} title={tv("sections.address")}>
				<Field label={t("street_address")} value={user.streetAddress} />
				<Field label={t("city")} value={user.city} />
				<Field label={t("zip_code")} value={user.zipCode} />
				<Field label={t("province")} value={user.province?.toUpperCase()} />
				<Field label={t("state")} value={user.state} />
			</Group>

			<Group icon={Wind} title={tv("sections.pilot")}>
				<Field label={t("sport")} value={sport} />
				<Field
					label={t("vds_number")}
					value={
						user.vdsNumber && (
							<>
								{user.vdsNumber}
								{user.vdsReleasedOn && (
									<span className="block text-sm font-normal text-muted-foreground">
										{tv("vds_released", {
											date: formatItalianDate(user.vdsReleasedOn),
										})}
									</span>
								)}
							</>
						)
					}
				/>
				<Field
					label={t("medical_exam_valid_date")}
					value={
						user.medicalExamValidUntil &&
						medical &&
						MedicalIcon && (
							<span className="flex flex-wrap items-center gap-2">
								{formatItalianDate(user.medicalExamValidUntil)}
								<span
									className={cn(
										"inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset",
										MEDICAL_BADGE[medical].className,
									)}
								>
									<MedicalIcon className="size-3.5" aria-hidden />
									{tv(`medical.${medical}`)}
								</span>
							</span>
						)
					}
				/>
				<Field label={t("fivl_number")} value={user.fivlNumber} />
				<Field label={t("xcontest_id")} value={user.xcontestId} />
				<Field label={t("ogn_callsign")} value={user.ognCallsign} />
				<Field label={t("ogn_hex")} value={user.ognHex} />
			</Group>
		</div>
	);
}

function Group({
	icon: Icon,
	title,
	children,
}: {
	icon: LucideIcon;
	title: string;
	children: ReactNode;
}) {
	return (
		<section className="rounded-3xl border bg-card p-6">
			<h3 className="flex items-center gap-2.5 font-heading text-sm tracking-wide text-muted-foreground uppercase">
				<span className="flex size-8 items-center justify-center rounded-full bg-brand-lime/25 text-brand-ink">
					<Icon className="size-4" aria-hidden />
				</span>
				{title}
			</h3>
			<dl className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">{children}</dl>
		</section>
	);
}

function Field({
	label,
	value,
	className,
}: {
	label: string;
	value: ReactNode;
	className?: string;
}) {
	const t = useTranslations("ProfileView");
	const empty = value === null || value === undefined || value === "";
	return (
		<div>
			<dt className="text-sm text-muted-foreground">{label}</dt>
			<dd
				className={cn(
					"mt-0.5 font-medium break-words",
					empty && "font-normal text-muted-foreground/70 italic",
					!empty && className,
				)}
			>
				{empty ? t("not_set") : value}
			</dd>
		</div>
	);
}
