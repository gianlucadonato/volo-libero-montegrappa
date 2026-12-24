import type { LocationType } from "@/components/LocationCard";
import { PUBLIC_MEDIA_BASE_URL } from "@/config/constants";

// Take-offs of the Monte Grappa flying area, shown as cards on /decolli and as
// pins on the locations map and the live map, with the field outlined there
// when `outline` is set. Only language-neutral data lives here: the texts
// (title, description, warnings) are in messages/*.json under
// Locations.takeoffs.<id>. `table.direction` ("Direzione vento") stays in
// Italian ("sud - sud/est"): it feeds the wind rose and is shown as compass
// abbreviations ("S - SE") in every language, see lib/wind-directions.ts.
export const TAKEOFFS: LocationType[] = [
	{
		id: "stella",
		name: "Stella Alpina",
		area: "Borso del Grappa - TV",
		image: `${PUBLIC_MEDIA_BASE_URL}/locations/decollo-stella-alpina.jpg`,
		outline: [
			[45.819587, 11.763025],
			[45.819082, 11.763433],
			[45.819243, 11.763911],
			[45.819639, 11.763605],
			[45.819602, 11.763347],
			[45.819654, 11.763251],
		],
		table: {
			location: "Prai di Semonzo",
			altitude: "702 m",
			direction: "Sud",
			topLanding: false,
			gps: "45.81948, 11.76342",
			food: false,
			toilets: true,
			parking: false,
		},
	},
	{
		id: "tappeti",
		name: "Tappeti",
		area: "Borso del Grappa - TV",
		image: `${PUBLIC_MEDIA_BASE_URL}/locations/decollo-tappeti.jpg`,
		outline: [
			[45.823582, 11.768498],
			[45.823212, 11.768648],
			[45.82338, 11.769185],
			[45.823687, 11.769136],
		],
		table: {
			location: "Col del Puppolo",
			altitude: "830 m",
			direction: "sud - sud/est - sud/ovest",
			topLanding: false,
			gps: "45.8235, 11.76875",
			food: "100 m",
			toilets: true,
			parking: "100 m",
		},
	},
	{
		id: "pedana-delta",
		name: "Pedana Delta",
		area: "Borso del Grappa - TV",
		image: `${PUBLIC_MEDIA_BASE_URL}/locations/decollo-pedana.jpg`,
		table: {
			location: "Col del Puppolo",
			altitude: "866 m",
			direction: "est - sud/est",
			topLanding: false,
			gps: "45.82441, 11.77124",
			food: true,
			parking: true,
		},
	},
	{
		id: "casette",
		name: "Casette",
		area: "Borso del Grappa - TV",
		image: `${PUBLIC_MEDIA_BASE_URL}/locations/decollo-casette.jpg`,
		table: {
			location: "Col Serai",
			altitude: "1000 m",
			direction: "ovest - sud/ovest",
			topLanding: true,
			gps: "45.82814, 11.7683",
			food: false,
			parking: false,
		},
	},
	{
		id: "camol",
		name: "Baita Camol",
		area: "Camol",
		image: `${PUBLIC_MEDIA_BASE_URL}/locations/decollo-baita-camol.jpg`,
		table: {
			location: "Camol",
			altitude: "1230 m",
			direction: "sud - sud/ovest",
			topLanding: false,
			gps: "45.83964, 11.78608",
			food: "400 m",
			parking: "400 m",
		},
	},
	{
		id: "panettone",
		name: "Panettone",
		area: "Cima Grappa",
		image: `${PUBLIC_MEDIA_BASE_URL}/locations/decollo-panettone.jpg`,
		table: {
			location: "Monte Meda - Cima Grappa",
			altitude: "1550 m",
			direction: "est - sud/est - ovest",
			topLanding: true,
			gps: "45.86126, 11.8043",
			food: false,
			parking: true,
		},
	},
	{
		id: "campeggia",
		name: "Col Campeggia",
		area: "Col Campeggia",
		image: `${PUBLIC_MEDIA_BASE_URL}/locations/decollo-col-campeggia.jpg`,
		outline: [
			[45.837291, 11.748305],
			[45.83694, 11.74867],
			[45.837388, 11.749529],
			[45.837747, 11.749078],
		],
		table: {
			location: "Col Campeggia",
			altitude: "1080 m",
			direction: "sud/sud est",
			topLanding: true,
			gps: "45.83708, 11.74869",
			food: false,
			toilets: false,
			parking: true,
		},
	},
	{
		id: "antenne",
		name: "Antenne",
		area: "Costalunga",
		image: `${PUBLIC_MEDIA_BASE_URL}/locations/decollo-antenne.jpg`,
		outline: [
			[45.811876, 11.744668],
			[45.811528, 11.745049],
			[45.811767, 11.745414],
			[45.81228, 11.745253],
			[45.812407, 11.745033],
		],
		table: {
			location: "Costalunga",
			altitude: "750 m",
			direction: "est",
			topLanding: true,
			gps: "45.81195, 11.74501",
			food: false,
			parking: true,
		},
	},
];
