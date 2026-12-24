import type { LocationType } from "@/components/LocationCard";
import { PUBLIC_MEDIA_BASE_URL } from "@/config/constants";

// Landings of the Monte Grappa flying area, shown as cards on /atterraggi and as
// pins on the locations map and the live map, with the field outlined there
// when `outline` is set. Only language-neutral data lives here: the texts
// are in messages/*.json under Locations.landings.<id>.
export const LANDINGS: LocationType[] = [
	{
		id: "garden",
		name: "Garden Relais",
		area: "Semonzo del Grappa - TV",
		image: `${PUBLIC_MEDIA_BASE_URL}/locations/atterraggi-garden-vento-sud-est-ovest.jpg`,
		outline: [
			[45.806763, 11.784822],
			[45.806992, 11.785459],
			[45.806101, 11.786006],
			[45.806318, 11.786596],
			[45.804758, 11.787592],
			[45.804696, 11.786463],
			[45.805526, 11.785801],
			[45.80539, 11.785154],
			[45.805739, 11.784972],
			[45.805933, 11.785326],
		],
		table: {
			location: "Semonzo",
			altitude: "130 m",
			gps: "45.80653, 11.78532",
			food: true,
			toilets: true,
			parking: true,
		},
	},
	{
		id: "paradiso",
		name: "Paradiso",
		area: "Semonzo del Grappa - TV",
		image: `${PUBLIC_MEDIA_BASE_URL}/locations/atterraggi-paradiso-vento-sud-est-ovest.jpg`,
		outline: [
			[45.807743, 11.770864],
			[45.807291, 11.76964],
			[45.808491, 11.768888],
			[45.80964, 11.768094],
			[45.809774, 11.768352],
			[45.808611, 11.769211],
			[45.808955, 11.770134],
		],
		table: {
			location: "Semonzo del Grappa",
			altitude: "190 m",
			gps: "45.80818, 11.7699",
			food: "100 m",
			toilets: true,
			parking: true,
		},
	},
];
