import { getTranslations } from "next-intl/server";
import LiveMapLoader from "@/components/live-map/LiveMapLoader";
import { allLocationPins } from "@/components/locations/location-pins";
import { pageMetadata } from "@/lib/page-metadata";

export async function generateMetadata() {
	return pageMetadata("live", { path: "/live" });
}

export default async function LivePage() {
	const t = await getTranslations("Locations");
	// The club's take-offs and landings, drawn on the map with their fields.
	const sites = allLocationPins((kind, name) => t(`${kind}Title`, { name }));
	return <LiveMapLoader sites={sites} />;
}
