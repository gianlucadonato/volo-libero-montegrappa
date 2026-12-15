import Image from "next/image";
import { useTranslations } from "next-intl";
import ExpandableText from "@/components/ExpandableText";
import { Timeline } from "@/components/ui/timeline";

// Each period's heading and text live in messages/*.json under
// ClubPage.history.<id>.
const periods = [
	{ id: "origins", years: "1973 - 1979", image: "/storia/STORIA_1.png" },
	{ id: "eighties", years: "1980 - 1990", image: "/storia/STORIA_1980.png" },
	{ id: "boom", years: "1990 - 2009", image: "/storia/STORIA_1990.png" },
	{
		id: "story_continues",
		years: "2009 - 2014",
		image: "/storia/STORIA_2014.png",
	},
	{ id: "farewell", years: "2015 - 2019", image: "/storia/STORIA_2019.png" },
] as const;

export default function TimelineBox() {
	const t = useTranslations("ClubPage");

	const data = periods.map(({ id, years, image }) => ({
		title: years,
		content: (
			<article className="max-w-2xl">
				<h3 className="font-heading text-2xl uppercase md:text-3xl">
					{t(`history.${id}.title`)}
				</h3>
				<Image
					src={image}
					alt={t(`history.${id}.title`)}
					width={500}
					height={400}
					sizes="(max-width: 640px) 100vw, 448px"
					// The files carry their own lime frame and margin.
					className="mt-6 w-full max-w-md"
				/>
				<div className="mt-6">
					<ExpandableText moreLabel={t("read_more")} lessLabel={t("read_less")}>
						<p className="leading-relaxed text-muted-foreground">
							{t.rich(`history.${id}.body`, {
								strong: (chunks) => (
									<strong className="text-foreground">{chunks}</strong>
								),
								br: () => <br />,
							})}
						</p>
					</ExpandableText>
				</div>
			</article>
		),
	}));

	return <Timeline data={data} />;
}
