import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

// width/height are the files' real sizes; the files are cropped to the logo,
// with no transparent padding, so the sizing below sees the actual mark.
const poweredBy = [
	{
		title: "Vivere il Grappa",
		href: "https://www.vivereilgrappa.it/it/",
		icon: "/sponsors/vivere-il-grappa-LOGO.png",
		width: 277,
		height: 114,
	},
	{
		title: "Manta ASD",
		href: "https://mantaonline.it/it/",
		icon: "/sponsors/MANTA-ASD-LOGO.png",
		width: 194,
		height: 25,
	},
	{
		title: "Montegrappa Tandem Team",
		href: "https://www.montegrappatandemteam.it/",
		icon: "/sponsors/TANDEM-TEAM-LOGO.png",
		width: 200,
		height: 60,
	},
	{
		title: "Airsports Montegrappa",
		href: "https://www.airsportsmontegrappa.it/",
		icon: "/sponsors/airsports-montegrappa.png",
		width: 622,
		height: 104,
	},
	{
		title: "Tandem Fly Montegrappa",
		href: "https://www.tandemflymontegrappa.com",
		icon: "/sponsors/tandem-fly.webp",
		width: 219,
		height: 96,
	},
];

// Logos have very different shapes (2:1 up to 8:1), so the same height makes
// the wide ones look tiny. Giving each the same area makes them look equally
// big; the width cap keeps the widest within its grid cell.
const LOGO_AREA = 7600;
const MAX_WIDTH = 200;

function logoSize(width: number, height: number) {
	const ratio = width / height;
	const w = Math.min(Math.sqrt(LOGO_AREA * ratio), MAX_WIDTH);
	return { width: Math.round(w), height: Math.round(w / ratio) };
}

export default async function Powered() {
	const t = await getTranslations("Homepage");
	return (
		<section className="border-t py-16">
			<div className="mx-auto max-w-6xl px-4">
				<h2 className="text-center text-sm font-semibold tracking-[0.18em] text-muted-foreground uppercase">
					{t("partners.title")}
				</h2>
				<ul className="mt-10 grid grid-cols-2 items-center gap-x-8 gap-y-10 sm:grid-cols-3 md:grid-cols-5">
					{poweredBy.map((logo) => {
						const size = logoSize(logo.width, logo.height);
						return (
							<li key={logo.title} className="flex justify-center">
								<Link
									href={logo.href}
									target="_blank"
									rel="noopener noreferrer"
									className="rounded-md opacity-70 grayscale transition hover:opacity-100 hover:grayscale-0 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-brand-navy focus-visible:ring-offset-4 focus-visible:outline-none focus-visible:grayscale-0"
								>
									<Image
										src={logo.icon}
										alt={logo.title}
										width={size.width}
										height={size.height}
										style={{ width: size.width }}
										className="h-auto max-w-full"
									/>
								</Link>
							</li>
						);
					})}
				</ul>
			</div>
		</section>
	);
}
