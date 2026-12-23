import LiveMapLoader from "@/components/live-map/LiveMapLoader";
import { pageMetadata } from "@/lib/page-metadata";

export async function generateMetadata() {
	return pageMetadata("live", { path: "/live" });
}

export default function LivePage() {
	return <LiveMapLoader />;
}
