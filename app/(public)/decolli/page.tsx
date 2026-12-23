import LocationsPage from "@/components/locations/LocationsPage";
import { pageMetadata } from "@/lib/page-metadata";

export async function generateMetadata() {
	return pageMetadata("takeoffs", { path: "/decolli", image: "take-offs" });
}

export default function DecolliPage() {
	return <LocationsPage kind="takeoff" />;
}
