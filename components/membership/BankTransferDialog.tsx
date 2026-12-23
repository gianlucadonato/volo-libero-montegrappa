"use client";

import { Landmark } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import CopyButton from "@/components/CopyButton";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { SECRETARY_EMAIL } from "@/config/constants";

const ACCOUNT_HOLDER = "ASD VOLOLIBERO MONTEGRAPPA";
const BANK = "Banca del Veneto Centrale – Filiale di Borso del Grappa";
const IBAN = "IT78B0859061490000900030664";

/** The club's bank details and what to do after paying by transfer. */
export default function BankTransferDialog({
	year,
	price,
}: {
	year: number;
	/** Formatted with its currency; null when it is not available. */
	price: string | null;
}) {
	const t = useTranslations("MembershipPage.transfer");
	const email = () => (
		<a
			href={`mailto:${SECRETARY_EMAIL}`}
			className="font-semibold text-brand-navy underline underline-offset-4"
		>
			{SECRETARY_EMAIL}
		</a>
	);

	return (
		<Dialog>
			<DialogTrigger className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-white/40 px-6 font-semibold transition-colors hover:border-white hover:bg-white/10 focus-visible:ring-4 focus-visible:ring-white/40 focus-visible:outline-none">
				<Landmark className="size-5" aria-hidden="true" />
				{t("open")}
			</DialogTrigger>
			<DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl p-6 sm:max-w-lg">
				<DialogHeader>
					<DialogTitle className="font-heading text-2xl uppercase">
						{t("title")}
					</DialogTitle>
					<DialogDescription>{t("description")}</DialogDescription>
				</DialogHeader>
				<ol className="list-decimal space-y-4 pl-5 marker:font-bold marker:text-brand-navy">
					<li>
						{t("step_transfer")}
						<dl className="mt-3 -ml-5 space-y-3 rounded-2xl bg-muted p-4 text-sm">
							<Detail label={t("holder")}>
								{ACCOUNT_HOLDER}
								<span className="block font-normal text-muted-foreground">
									{BANK}
								</span>
							</Detail>
							<Detail
								label="IBAN"
								action={
									<CopyButton
										value={IBAN}
										label={t("copy")}
										copiedLabel={t("copied")}
										className="h-9 shrink-0 gap-1.5 bg-background px-3 text-xs [&_svg]:size-3.5"
									/>
								}
							>
								<span className="font-mono break-all">{IBAN}</span>
							</Detail>
							<Detail label={t("reason")}>
								{/* Read by the club, so in Italian whatever the language. */}
								Iscrizione socio {year} - [{t("full_name")}]
							</Detail>
							{price && <Detail label={t("amount")}>{price}</Detail>}
						</dl>
					</li>
					<li>{t.rich("step_receipt", { email })}</li>
					<li>{t("step_active")}</li>
				</ol>
				<p className="text-sm text-muted-foreground">
					{t.rich("questions", { email })}
				</p>
			</DialogContent>
		</Dialog>
	);
}

function Detail({
	label,
	action,
	children,
}: {
	label: string;
	action?: ReactNode;
	children: ReactNode;
}) {
	return (
		<div className="flex items-end justify-between gap-3">
			<div className="min-w-0">
				<dt className="text-xs text-muted-foreground">{label}</dt>
				<dd className="font-semibold">{children}</dd>
			</div>
			{action}
		</div>
	);
}
