import LocationsPage from "@/components/locations/LocationsPage";
import { pageMetadata } from "@/lib/page-metadata";

export async function generateMetadata() {
	return pageMetadata("landings", {
		path: "/atterraggi",
		image: "landing-field",
	});
}

export default function AtterraggiPage() {
	return <LocationsPage kind="landing" />;
}
