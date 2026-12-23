import { ServerBlockNoteEditor } from "@blocknote/server-util";
import { sanitizeEditorHtml } from "@/lib/editor-html";
import { type NewsPartialBlock, newsSchema } from "@/lib/news-schema";

/**
 * Renders stored news blocks to the HTML shown on the public page. Runs once
 * on save, so the page itself needs neither the editor nor jsdom.
 */
let editor: ReturnType<typeof createEditor> | undefined;

function createEditor() {
	return ServerBlockNoteEditor.create({ schema: newsSchema });
}

export async function renderNewsHtml(
	blocks: NewsPartialBlock[],
): Promise<string> {
	editor ??= createEditor();
	const html = await editor.blocksToHTMLLossy(blocks);
	return sanitizeEditorHtml(html);
}
