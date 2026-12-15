import type { ReactNode } from "react";

/*
 * The site's lime highlight behind key words of a heading (`.highlight` in
 * globals.css). Pass these to `t.rich` for messages that mark the words with
 * <hl>…</hl>.
 */
export const highlight = (chunks: ReactNode) => (
	<span className="highlight">{chunks}</span>
);

/** Variant for white text on dark backgrounds: a thinner underline stroke. */
export const highlightOnDark = (chunks: ReactNode) => (
	<span className="highlight highlight-on-dark">{chunks}</span>
);
