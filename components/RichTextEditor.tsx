"use client";

import "@blocknote/core/fonts/inter.css";
import "@blocknote/shadcn/style.css";

import { it } from "@blocknote/core/locales";
import {
	BlockNoteViewEditor,
	blockTypeSelectItems,
	FormattingToolbar,
	useCreateBlockNote,
} from "@blocknote/react";
import { BlockNoteView } from "@blocknote/shadcn";
import { useState } from "react";
import { uploadNewsImageApi } from "@/lib/api-client";
import { parseEditorHtml } from "@/lib/editor-parse";
import {
	type NewsBlock,
	type NewsPartialBlock,
	newsSchema,
} from "@/lib/news-schema";
import { cn } from "@/lib/utils";

type Props = {
	/** Read once on mount: the editor owns the document from then on. */
	initialContent?: NewsPartialBlock[];
	/** The same, for text stored as HTML. Ignored when there are blocks. */
	initialHtml?: string;
	onChange?: (blocks: NewsBlock[]) => void;
	/** The document as HTML. The server must sanitise it before storing it. */
	onHtmlChange?: (html: string) => void;
	onUploadError?: () => void;
	/** Shown while the document is empty. */
	placeholder?: string;
	className?: string;
};

/**
 * The Notion-like text editor of news and events, with its toolbar always in
 * view. Browser only: load it through next/dynamic with `ssr: false`.
 */
export default function RichTextEditor({
	initialContent,
	initialHtml,
	onChange,
	onHtmlChange,
	onUploadError,
	placeholder,
	className,
}: Props) {
	// Parsed once: the options are only read when the editor is created.
	const [content] = useState(() =>
		initialContent?.length || !initialHtml
			? initialContent
			: parseEditorHtml(initialHtml),
	);
	const editor = useCreateBlockNote({
		schema: newsSchema,
		dictionary: placeholder
			? {
					...it,
					placeholders: { ...it.placeholders, emptyDocument: placeholder },
				}
			: it,
		// An empty array is not a valid document; undefined gives one empty paragraph.
		initialContent: content?.length ? content : undefined,
		uploadFile: async (file) => {
			const { data, error } = await uploadNewsImageApi(file);
			if (error || !data) {
				onUploadError?.();
				throw new Error("Editor image upload failed");
			}
			return data.url;
		},
	});

	// Three heading levels are plenty for a news or an event, and collapsible
	// headings only clutter the list.
	const textStyles = blockTypeSelectItems(editor).filter(
		({ type, props }) =>
			type !== "heading" || (Number(props?.level) <= 3 && !props?.isToggleable),
	);

	return (
		// The editor keeps 54px free on each side for its drag handles, too much
		// on a phone.
		<BlockNoteView
			editor={editor}
			theme="light"
			formattingToolbar={false}
			renderEditor={false}
			className={cn(
				"[&_.bn-editor]:min-h-80 [&_.bn-editor]:bg-transparent! [&_.bn-editor]:py-4 max-sm:[&_.bn-editor]:px-4!",
				className,
			)}
			onChange={() => {
				onChange?.(editor.document);
				onHtmlChange?.(editor.blocksToHTMLLossy(editor.document));
			}}
		>
			{/* Stops below the site header while a long text scrolls. */}
			<div className="sticky top-18 z-10 rounded-t-xl border-b bg-background p-1 [&_.bn-toolbar]:flex-wrap [&_.bn-toolbar]:border-0 [&_.bn-toolbar]:p-0 [&_.bn-toolbar]:shadow-none [&_[role=combobox]]:min-w-48">
				<FormattingToolbar blockTypeSelectItems={textStyles} />
			</div>
			<BlockNoteViewEditor />
		</BlockNoteView>
	);
}
