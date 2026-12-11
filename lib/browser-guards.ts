/**
 * Browser-side guards against errors that are not bugs in our code but still
 * broke pages for real visitors. Installed from instrumentation-client.ts, so
 * they run before React hydrates.
 */

/**
 * Lets React survive in-browser page translation.
 *
 * Google Translate (Chrome's built-in "translate this page") swaps text nodes
 * for its own <font> elements. On its next update React tries to remove or
 * insert next to a node it no longer owns, and the DOM throws NotFoundError
 * from removeChild/insertBefore, which takes the page down
 * (facebook/react#11538). PostHog showed this on /login, /club, /meteo,
 * /verify-email and /signup, almost always from German, English, Polish,
 * Lithuanian or Czech browsers: foreign pilots reading the Italian site.
 *
 * Blocking translation (translate="no") would hide the site from them, so
 * instead the two calls skip a node that has already moved, the workaround
 * suggested on that React issue. The translated text may go stale until the
 * next render, which beats a crashed page.
 */
export function guardDomAgainstTranslation() {
	if (typeof Node !== "function" || !Node.prototype) return;

	const originalRemoveChild = Node.prototype.removeChild;
	Node.prototype.removeChild = function removeChild<T extends Node>(
		this: Node,
		child: T,
	): T {
		if (child.parentNode !== this) return child;
		return originalRemoveChild.call(this, child) as T;
	};

	const originalInsertBefore = Node.prototype.insertBefore;
	Node.prototype.insertBefore = function insertBefore<T extends Node>(
		this: Node,
		node: T,
		child: Node | null,
	): T {
		if (child && child.parentNode !== this) return node;
		return originalInsertBefore.call(this, node, child) as T;
	};
}

const RELOAD_KEY = "vlm:stale-chunk-reload";
// Long enough to stop a reload loop if the chunk is missing for another
// reason (an outage, a bad deploy), short enough to recover on the next deploy.
const RELOAD_COOLDOWN_MS = 60_000;

function isChunkLoadError(reason: unknown): boolean {
	if (!(reason instanceof Error)) return false;
	return (
		reason.name === "ChunkLoadError" ||
		/Loading chunk [\w-]+ failed|Failed to load chunk/i.test(reason.message)
	);
}

/**
 * Reloads the page once when a lazy JavaScript chunk fails to load.
 *
 * A tab opened before a deploy still references the previous build's chunks,
 * which the new image no longer serves. Navigations already reload on their
 * own (`deploymentId` in next.config.ts); this covers a chunk the current
 * page loads lazily, such as a map or a dialog.
 */
export function reloadOnStaleChunk() {
	const handle = (reason: unknown) => {
		if (!isChunkLoadError(reason)) return;
		try {
			const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
			if (Date.now() - last < RELOAD_COOLDOWN_MS) return;
			sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
		} catch {
			// Storage blocked (private mode, settings): without the loop guard,
			// leave the error to the page rather than risk reloading forever.
			return;
		}
		window.location.reload();
	};

	window.addEventListener("error", (event) => handle(event.error));
	window.addEventListener("unhandledrejection", (event) =>
		handle(event.reason),
	);
}
