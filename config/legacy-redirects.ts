/**
 * The old WordPress site's gallery pages and the albums that replaced them, so
 * links shared before the move still work. Album slugs never change.
 */
const albumPages: Record<string, string[]> = {
	"hike-fly-experience-2020": [
		"/gallery-hikefly-experience-2020",
		"/hikefly-experience-2020-foto",
		"/bwg_gallery/hikefly-experience-2020",
	],
	"hike-fly-experience-2021": [
		"/hikefly-experience-2021-foto",
		"/bwg_gallery/hikefly-experience-2021",
		"/bwg_gallery/hikefly-experience-2021-2",
	],
	"anda-rianda-festa-san-floriano-2019": [
		"/gallery-festa-valle-san-floriano-2019",
		"/bwg_gallery/anda-rianda-11-festa-san-floriano-2019",
	],
	"trofeo-montegrappa-2019": [
		"/gallery-trofeo-montegrappa-2019",
		"/bwg_gallery/trofeo-montegrappa-2019",
	],
	"trofeo-parazoo-2019": [
		"/gallery-trofeo-parazoo-2019",
		"/bwg_gallery/2-trofeo-parazoo-2019",
	],
	"campionato-triveneto-parapendio-2019": [
		"/gallery-finale-triveneto-2019",
		"/bwg_gallery/campionato-triveneto-parapendio-2019",
	],
	varie: ["/bwg_gallery/varie-ed-eventuali-1"],
};

export const legacyRedirects = [
	...Object.entries(albumPages).flatMap(([slug, sources]) =>
		sources.map((source) => ({
			source,
			destination: `/foto/${slug}`,
			permanent: true,
		})),
	),
	{ source: "/bwg_album/albums-2019", destination: "/foto", permanent: true },
];
