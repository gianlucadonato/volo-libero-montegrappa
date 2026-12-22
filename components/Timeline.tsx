import Image from "next/image";
import { useTranslations } from "next-intl";
import HistoryPhotos from "@/components/club/HistoryPhotos";
import ExpandableText from "@/components/ExpandableText";
import { Timeline } from "@/components/ui/timeline";

// Each period's heading and text live in messages/*.json under
// ClubPage.history.<id>; the photos' descriptions under ClubPage.history_photos.
const periods = [
	{
		id: "origins",
		years: "1973 - 1979",
		image: "/storia/STORIA_1.png",
		photos: [],
	},
	{
		id: "eighties",
		years: "1980 - 1990",
		image: "/storia/STORIA_1980.png",
		photos: [],
	},
	{
		id: "boom",
		years: "1990 - 2009",
		image: "/storia/STORIA_1990.png",
		photos: [
			{ file: "1990s-4", alt: "nineties_glider", width: 800, height: 491 },
			{ file: "1990s-2", alt: "nineties_landing", width: 398, height: 427 },
			{ file: "1990s-1", alt: "nineties_glider", width: 454, height: 581 },
		],
	},
	{
		id: "story_continues",
		years: "2009 - 2014",
		image: "/storia/STORIA_2014.png",
		photos: [
			{ file: "2014-expo", alt: "expo", width: 1024, height: 768 },
			{ file: "2014-team", alt: "pilots_evening", width: 1024, height: 768 },
			{ file: "2014-landing", alt: "landing_stands", width: 960, height: 640 },
			{ file: "2014-hang-glider", alt: "hang_glider", width: 700, height: 466 },
			{ file: "2014-gliders", alt: "landing_gliders", width: 700, height: 424 },
			{ file: "2014-cake", alt: "anniversary_cake", width: 540, height: 960 },
		],
	},
	{
		id: "farewell",
		years: "2015 - 2019",
		image: "/storia/STORIA_2019.png",
		photos: [
			{
				file: "2019-world-champions",
				alt: "world_champions",
				width: 960,
				height: 640,
			},
			{ file: "2019-group", alt: "group", width: 1024, height: 768 },
			{ file: "2019-flavio", alt: "flavio", width: 576, height: 960 },
		],
	},
] as const;

export default function TimelineBox() {
	const t = useTranslations("ClubPage");

	const data = periods.map(({ id, years, image, photos }) => ({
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
				{photos.length > 0 && (
					<HistoryPhotos
						photos={photos.map(({ file, alt, width, height }) => ({
							src: `/storia/photos/${file}.webp`,
							alt: t(`history_photos.${alt}`),
							width,
							height,
						}))}
					/>
				)}
			</article>
		),
	}));

	return <Timeline data={data} />;
}
