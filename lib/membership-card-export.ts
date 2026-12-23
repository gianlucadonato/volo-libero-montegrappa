/**
 * Saves part of the membership dialog (the card, or the QR code) as a PNG, in
 * the browser. The capture library is loaded on demand: it is only needed when
 * a member downloads one.
 */

/** Pixels per CSS pixel: sharp enough to print or zoom into. */
const CAPTURE_SCALE = 4;
const CAPTURE_TIMEOUT_MS = 15_000;

export async function downloadAsPng(element: HTMLElement, fileName: string) {
	const { domToPng } = await import("modern-screenshot");
	const png = await domToPng(element, {
		scale: CAPTURE_SCALE,
		backgroundColor: null,
		// Fail (and tell the user) rather than wait forever on an image that
		// never loads.
		timeout: CAPTURE_TIMEOUT_MS,
	});
	const link = document.createElement("a");
	link.href = png;
	link.download = `${fileName}.png`;
	link.click();
}
