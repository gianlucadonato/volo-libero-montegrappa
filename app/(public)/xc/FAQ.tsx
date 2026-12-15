"use client";

import { useTranslations } from "next-intl";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";

const FAQ_IDS = ["whoCan", "howMany", "whenFly", "whenCollect", "prizes"];

export default function FAQ() {
	const t = useTranslations("XcMontegrappaFAQ");

	return (
		<Accordion type="single" collapsible className="gap-3">
			{FAQ_IDS.map((id) => (
				<AccordionItem
					key={id}
					value={id}
					className="rounded-2xl border bg-card px-6 shadow-sm not-last:border-b"
				>
					<AccordionTrigger className="py-5 text-base font-semibold hover:no-underline">
						{t(`items.${id}.question`)}
					</AccordionTrigger>
					<AccordionContent className="pb-5 text-base leading-relaxed text-muted-foreground">
						{t(`items.${id}.answer`)}
					</AccordionContent>
				</AccordionItem>
			))}
		</Accordion>
	);
}
