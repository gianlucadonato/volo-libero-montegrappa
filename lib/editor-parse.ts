import { BlockNoteEditor } from "@blocknote/core";
import { type NewsPartialBlock, newsSchema } from "@/lib/news-schema";

const TEXT_BLOCKS = "p, h1, h2, h3, h4, h5, h6";

/**
 * Rearranges HTML that BlockNote would read wrongly. Old event texts, from
 * the previous website and editor, hold structures its blocks can't nest.
 */
function prepare(html: string): string {
	const { body } = new DOMParser().parseFromString(html, "text/html");

	// A quote holds only text: headings and lists in it would be moved out of
	// order, so such a quote becomes normal text.
	for (const quote of body.querySelectorAll("blockquote")) {
		if (quote.querySelector("h1, h2, h3, h4, h5, h6, ul, ol, table")) {
			quote.replaceWith(...quote.childNodes);
		}
	}

	// An image is a block of its own: next to text in a paragraph it is lost.
	for (const image of body.querySelectorAll("img")) {
		const block = image.closest(TEXT_BLOCKS);
		if (block?.textContent?.trim()) block.before(image);
	}

	// A line break in the source after a <br> would show as a leading space.
	for (const br of body.querySelectorAll("br")) {
		const next = br.nextSibling;
		if (next?.nodeType === Node.TEXT_NODE) {
			next.textContent = (next.textContent ?? "").replace(
				/^[ \t]*[\r\n]\s*/,
				"",
			);
		}
	}

	return body.innerHTML;
}

/** Reads stored HTML into editor blocks. Browser only. */
export function parseEditorHtml(html: string): NewsPartialBlock[] {
	return BlockNoteEditor.create({ schema: newsSchema }).tryParseHTMLToBlocks(
		prepare(html),
	);
}
