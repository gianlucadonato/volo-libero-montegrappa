"use client";

import dynamic from "next/dynamic";
import type { LocationPin } from "@/components/locations/location-pins";

// Leaflet touches `window` on import, so the map only loads in the browser.
const LiveMap = dynamic(() => import("@/components/live-map/LiveMap"), {
	ssr: false,
	loading: () => (
		<div className="h-[calc(100dvh-4.5rem)] w-full animate-pulse bg-muted" />
	),
});

export default function LiveMapLoader({ sites }: { sites: LocationPin[] }) {
	return <LiveMap sites={sites} />;
}
