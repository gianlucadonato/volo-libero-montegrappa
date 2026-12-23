/**
 * Link previews (WhatsApp, Telegram, Facebook) show a page's og:image. Each
 * page shares the photo of its own banner, but not the banner file itself:
 * banners are 3:1 WebP, previews want about 1.91:1, and WhatsApp does not
 * reliably show WebP. So every banner has a 1200×630 JPEG copy under
 * `public/_static/og/`, cropped the way the banner is.
 *
 * After adding or changing an entry (or its source photo), run
 * `pnpm og:images` and commit the JPEGs; a test checks they are all there.
 */
export const OG_IMAGE_SOURCES = {
	club: { src: "public/club.webp" },
	contacts: { src: "public/banners/contacts.webp" },
	directions: { src: "public/banners/directions.webp" },
	events: { src: "public/home/home1.jpg" },
	"flying-area": { src: "public/banners/flying-area.webp" },
	gallery: { src: "public/banners/gallery.webp" },
	"landing-field": { src: "public/banners/landing-field.webp" },
	membership: { src: "public/banners/membership.webp" },
	news: { src: "public/banners/news.webp" },
	"take-offs": { src: "public/banners/take-offs.webp" },
	weather: { src: "public/banners/weather.webp" },
	// The meteo tool pages crop their banner from the top (`object-top`).
	windsock: { src: "public/banners/windsock.webp", position: "top" },
	xc: { src: "public/background/panettone.jpg" },
} satisfies Record<string, { src: string; position?: "top" | "centre" }>;

export type OgImageName = keyof typeof OG_IMAGE_SOURCES;

export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;

export function ogImagePath(name: OgImageName) {
	return `/_static/og/${name}.jpg`;
}

/** The og:image of a page whose banner is `name`. */
export function ogImage(name: OgImageName) {
	return {
		url: ogImagePath(name),
		width: OG_IMAGE_WIDTH,
		height: OG_IMAGE_HEIGHT,
	};
}
