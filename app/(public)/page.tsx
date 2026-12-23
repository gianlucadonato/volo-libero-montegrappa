import Image from "next/image";
import { getTranslations } from "next-intl/server";
import AboutSection from "@/components/home/AboutSection";
import ExploreGrid from "@/components/home/ExploreGrid";
import GalleryTeaser from "@/components/home/GalleryTeaser";
import HeroVideo from "@/components/home/HeroVideo";
import JoinSection from "@/components/home/JoinSection";
import Powered from "@/components/home/Powered";
import LatestNews from "@/components/news/LatestNews";
import { pageMetadata } from "@/lib/page-metadata";

export async function generateMetadata() {
	return pageMetadata("home", { path: "/" });
}

export default async function Home() {
	const t = await getTranslations("Homepage");

	return (
		<div>
			<HeroVideo />
			<AboutSection />
			<ExploreGrid />
			<LatestNews />
			<GalleryTeaser />
			<JoinSection />
			<Powered />
			<div className="relative h-36 sm:h-56 lg:h-80">
				<Image
					src="/Vista_del_Massiccio_del_Grappa.png"
					alt={t("panorama_alt")}
					fill
					sizes="100vw"
					className="object-cover"
				/>
				{/* Fades the panorama into the page above it. */}
				<div className="absolute inset-x-0 top-0 h-1/3 bg-linear-to-b from-background to-transparent" />
			</div>
		</div>
	);
}
