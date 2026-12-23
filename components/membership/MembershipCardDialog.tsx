"use client";

import {
	ChevronDown,
	CreditCard,
	Download,
	Loader2,
	QrCode,
	ShieldCheck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import posthog from "posthog-js";
import { useRef, useState } from "react";
import QRCode from "react-qr-code";
import { toast } from "sonner";
import { Button } from "@/components/extendui/button";
import {
	Dialog,
	DialogContent,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { downloadAsPng } from "@/lib/membership-card-export";
import { cn } from "@/lib/utils";
import MembershipCard, { type MembershipCardProps } from "./MembershipCard";

/**
 * Wraps a {@link MembershipCard} in a clickable trigger. The dialog it opens
 * is made for showing the membership from a phone: the QR code of the
 * verification page fills it, with the member's details under it. A card
 * without a QR (an expired year) is shown enlarged instead.
 *
 * Both can be downloaded as a PNG. The images come from copies kept in the
 * dialog off screen at a fixed size, not from what is on screen, so they are
 * the same from a phone or a desktop.
 */
export default function MembershipCardDialog(props: MembershipCardProps) {
	const t = useTranslations("MembershipCard");
	const { verifyUrl } = props;
	const cardRef = useRef<HTMLDivElement>(null);
	const qrRef = useRef<HTMLDivElement>(null);
	const [downloading, setDownloading] = useState<DownloadKind | null>(null);

	async function save(kind: DownloadKind) {
		const element = (kind === "card" ? cardRef : qrRef).current;
		if (!element) return;
		setDownloading(kind);
		try {
			await downloadAsPng(
				element,
				kind === "card"
					? `tessera-vlm-${props.year}`
					: `qr-tessera-vlm-${props.year}`,
			);
			posthog.capture("membership_card_downloaded", { kind });
		} catch (error) {
			posthog.captureException(error);
			toast.error(t("scarica_errore"));
		} finally {
			setDownloading(null);
		}
	}

	return (
		<Dialog>
			<DialogTrigger asChild>
				<button
					type="button"
					aria-label={t("apri_tessera")}
					className="group block w-full cursor-pointer rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
				>
					<MembershipCard
						{...props}
						className="transition-transform duration-200 group-hover:scale-[1.02] group-hover:shadow-2xl"
					/>
				</button>
			</DialogTrigger>
			{/* Capped below the fixed header (h-18, z-100), which sits above dialogs. */}
			<DialogContent className="max-h-[calc(100dvh-10rem)] max-w-[calc(100%-1.5rem)] gap-5 overflow-y-auto border-none p-5 sm:max-w-md sm:p-6">
				<DialogTitle className="sr-only">
					{t("tessera_socio")} {props.year}
				</DialogTitle>
				{verifyUrl ? (
					<QrView {...props} verifyUrl={verifyUrl} />
				) : (
					<MembershipCard {...props} qrSize={120} />
				)}
				{/* What gets downloaded. Off screen rather than hidden: a hidden
				    element cannot be captured as an image. */}
				<div
					aria-hidden
					className="pointer-events-none absolute top-0 -left-[10000px]"
				>
					<div ref={cardRef} className="w-[428px]">
						<MembershipCard {...props} qrSize={96} />
					</div>
					{verifyUrl && (
						// White margin around the code: scanners need a quiet zone.
						<div ref={qrRef} className="w-[320px] bg-white p-6">
							<QrWithLogo value={verifyUrl} expired={!props.isActive} />
						</div>
					)}
				</div>
				<div className="flex flex-wrap justify-center gap-2">
					{verifyUrl && (
						<Button variant="outline" asChild>
							<Link href={verifyUrl} target="_blank" rel="noopener noreferrer">
								<ShieldCheck className="mr-2 size-4" />
								{t("verifica")}
							</Link>
						</Button>
					)}
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button variant="outline" disabled={downloading !== null}>
								{downloading ? (
									<Loader2 className="mr-2 size-4 animate-spin" />
								) : (
									<Download className="mr-2 size-4" />
								)}
								{t("scarica")}
								<ChevronDown className="ml-1 size-4" />
							</Button>
						</DropdownMenuTrigger>
						{/* As wide as the button it opens from. */}
						<DropdownMenuContent
							align="center"
							className="w-(--radix-dropdown-menu-trigger-width)"
						>
							<DropdownMenuItem onSelect={() => save("card")}>
								<CreditCard className="size-4" />
								{t("scarica_tessera")}
							</DropdownMenuItem>
							{verifyUrl && (
								<DropdownMenuItem onSelect={() => save("qr")}>
									<QrCode className="size-4" />
									{t("scarica_qr")}
								</DropdownMenuItem>
							)}
						</DropdownMenuContent>
					</DropdownMenu>
				</div>
			</DialogContent>
		</Dialog>
	);
}

type DownloadKind = "card" | "qr";

/**
 * The verification QR code with the club logo in a circle at its centre,
 * ringed in red on an expired card.
 */
function QrWithLogo({ value, expired }: { value: string; expired: boolean }) {
	return (
		<div className="relative aspect-square w-full">
			{/* Level H survives up to ~30% of the code hidden; the round logo
			    covers about 3% of it, leaving room for scratches and glare. */}
			<QRCode
				value={value}
				level="H"
				fgColor="#0f1830"
				bgColor="#ffffff"
				size={256}
				viewBox="0 0 256 256"
				className="size-full"
			/>
			<div className="absolute inset-0 flex items-center justify-center">
				<div
					className={cn(
						"flex aspect-square w-[19%] items-center justify-center rounded-full bg-white p-[2.5%] ring-2",
						expired ? "ring-red-500" : "ring-[#0f1830]",
					)}
				>
					{/* Eager: the download copy is off screen, where a lazy image never
					    loads and the capture would wait for it forever. */}
					<Image
						src="/logo/LOGO_CLUB.png"
						alt=""
						width={96}
						height={96}
						loading="eager"
						className="size-full"
					/>
				</div>
			</div>
		</div>
	);
}

function QrView({
	firstName,
	lastName,
	memberId,
	sinceYear,
	year,
	isActive,
	verifyUrl,
}: MembershipCardProps & { verifyUrl: string }) {
	const t = useTranslations("MembershipCard");

	return (
		<div className="flex flex-col items-center text-center">
			<p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
				{t("tessera_socio")} {year}
			</p>

			{/* As large as the screen allows: width on phones, height on short ones. */}
			<div className="mt-4 w-[min(100%,calc(100dvh-24rem),22rem)] min-w-48">
				<QrWithLogo value={verifyUrl} expired={!isActive} />
			</div>

			<p className="mt-5 font-heading text-2xl leading-tight">
				{firstName} {lastName}
			</p>
			<div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
				<span
					className={
						isActive
							? "inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20"
							: "inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-red-600/20"
					}
				>
					<span
						className={
							isActive
								? "size-1.5 rounded-full bg-emerald-500"
								: "size-1.5 rounded-full bg-red-500"
						}
					/>
					{isActive ? t("attiva") : t("scaduta")}
				</span>
				<span>
					{t("numero")} {memberId} · {t("socio_dal")} {sinceYear}
				</span>
			</div>
		</div>
	);
}
