import localFont from "next/font/local";

/*
 * Self-hosted instead of next/font/google, so neither `pnpm dev` nor the build
 * downloads anything: a slow or blocked connection to Google Fonts used to
 * fall back to system fonts without failing. The files are the Latin-subset
 * variable fonts Google Fonts serves, and all three are under the SIL Open
 * Font License (see ./licenses). To update one, fetch the `css2` stylesheet
 * with a modern browser User-Agent and download the `latin` block's woff2.
 */

export const fontMontserrat = localFont({
	src: [
		{ path: "./Montserrat-latin.woff2", weight: "500 900", style: "normal" },
		{
			path: "./Montserrat-Italic-latin.woff2",
			weight: "500 900",
			style: "italic",
		},
	],
	variable: "--font-montserrat",
	display: "swap",
});

export const fontJetBrainsMono = localFont({
	src: "./JetBrainsMono-latin.woff2",
	weight: "100 800",
	variable: "--font-jetbrains-mono",
	display: "swap",
	// Only a few pages use it.
	preload: false,
});

export const fontCaveat = localFont({
	src: "./Caveat-latin.woff2",
	weight: "400 700",
	variable: "--font-caveat",
	display: "swap",
	// Only used for one heading on /xc.
	preload: false,
});
