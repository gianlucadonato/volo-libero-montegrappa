/**
 * Health check for the Obsidian knowledge vault in vlm-knowledge/ (rules in
 * vlm-knowledge/CLAUDE.md). Reports, without changing anything:
 *   - stale pages: a path in `sources` has commits after the page's `verified` SHA
 *   - missing source paths, missing or invalid frontmatter
 *   - broken [[wikilinks]], orphan pages (no inbound links), pages missing from index.md
 *
 *   pnpm kb:check             full report
 *   pnpm kb:check --summary   one line, empty when all is well (used by the SessionStart hook)
 *   pnpm kb:check --strict    exit 1 when anything is reported
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = execFileSync("git", ["rev-parse", "--show-toplevel"], {
	encoding: "utf8",
}).trim();
const VAULT = join(ROOT, "vlm-knowledge");
// Not wiki pages: Obsidian config, templates, raw notes, and the schema itself.
const SKIP_DIRS = new Set([".obsidian", "_templates", "inbox"]);
const NOT_PAGES = new Set(["CLAUDE.md"]);
// Entry points: nothing needs to link to them.
const ROOTS = new Set(["index", "log", "overview"]);
const TYPES = new Set([
	"system",
	"decision",
	"concept",
	"runbook",
	"gotcha",
	"overview",
	"index",
	"log",
]);

type Frontmatter = Record<string, string | string[]>;
type Page = {
	name: string;
	path: string;
	fm: Frontmatter | null;
	body: string;
};

function walk(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		if (entry.isDirectory()) {
			return SKIP_DIRS.has(entry.name) ? [] : walk(join(dir, entry.name));
		}
		return [join(dir, entry.name)];
	});
}

/** Just enough YAML for our frontmatter: scalars, inline [a, b] lists, block "- a" lists. */
function parseFrontmatter(text: string): {
	fm: Frontmatter | null;
	body: string;
} {
	const match = text.match(/^---\n([\s\S]*?)\n---\n?/);
	if (!match) return { fm: null, body: text };
	const fm: Frontmatter = {};
	let listKey: string | null = null;
	for (const line of match[1].split("\n")) {
		const item = line.match(/^\s+-\s+(.*)$/);
		if (item && listKey) {
			(fm[listKey] as string[]).push(unquote(item[1]));
			continue;
		}
		const pair = line.match(/^([\w-]+):\s*(.*)$/);
		if (!pair) continue;
		const [, key, raw] = pair;
		const value = raw.replace(/\s+#.*$/, "").trim();
		if (value === "") {
			fm[key] = [];
			listKey = key;
		} else if (value.startsWith("[") && value.endsWith("]")) {
			fm[key] = value
				.slice(1, -1)
				.split(",")
				.map((v) => unquote(v.trim()))
				.filter(Boolean);
			listKey = null;
		} else {
			fm[key] = unquote(value);
			listKey = null;
		}
	}
	return { fm, body: text.slice(match[0].length) };
}

function unquote(value: string): string {
	return value.replace(/^["'](.*)["']$/, "$1");
}

function str(fm: Frontmatter, key: string): string {
	const value = fm[key];
	return typeof value === "string" ? value : "";
}

function list(fm: Frontmatter, key: string): string[] {
	const value = fm[key];
	if (Array.isArray(value)) return value;
	return value ? [value] : [];
}

/** Link targets in the text, ignoring code, where [[x]] is only an example. */
function wikilinks(body: string): string[] {
	const prose = body.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
	return [
		...prose.matchAll(/!?\[\[([^\]|#^]+)(?:[#^][^\]|]*)?(?:\|[^\]]*)?\]\]/g),
	].map((m) => m[1].trim());
}

function git(args: string[]): string {
	return execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();
}

function commitExists(sha: string): boolean {
	try {
		git(["cat-file", "-e", `${sha}^{commit}`]);
		return true;
	} catch {
		return false;
	}
}

const files = walk(VAULT);
const linkable = new Set(
	files.map(
		(f) => relative(VAULT, f).split("/").pop()?.replace(/\.md$/, "") ?? "",
	),
);
const pages: Page[] = files
	.filter((f) => f.endsWith(".md") && !NOT_PAGES.has(relative(VAULT, f)))
	.map((path) => {
		const { fm, body } = parseFrontmatter(readFileSync(path, "utf8"));
		const name = path.split("/").pop()?.replace(/\.md$/, "") ?? "";
		return { name, path: relative(ROOT, path), fm, body };
	});

const problems: Record<string, string[]> = {
	stale: [],
	frontmatter: [],
	"missing sources": [],
	"broken links": [],
	orphans: [],
	"not in index": [],
};
const inbound = new Map<string, number>();
const indexLinks = new Set(
	wikilinks(pages.find((p) => p.name === "index")?.body ?? ""),
);

for (const page of pages) {
	const { fm, name } = page;
	for (const target of wikilinks(page.body)) {
		if (linkable.has(target)) {
			if (target !== name) inbound.set(target, (inbound.get(target) ?? 0) + 1);
		} else {
			problems["broken links"].push(`${page.path} → [[${target}]]`);
		}
	}
	if (!fm) {
		problems.frontmatter.push(`${page.path}: no frontmatter`);
		continue;
	}
	// Links in frontmatter (e.g. superseded_by) count as links too.
	for (const value of Object.values(fm).flat()) {
		for (const target of wikilinks(value)) {
			if (linkable.has(target))
				inbound.set(target, (inbound.get(target) ?? 0) + 1);
			else
				problems["broken links"].push(
					`${page.path} → [[${target}]] (frontmatter)`,
				);
		}
	}
	const type = str(fm, "type");
	if (!TYPES.has(type))
		problems.frontmatter.push(`${page.path}: type "${type}"`);
	if (ROOTS.has(name)) continue;
	if (!str(fm, "summary"))
		problems.frontmatter.push(`${page.path}: no summary`);
	if (!indexLinks.has(name)) problems["not in index"].push(page.path);

	const sources = list(fm, "sources");
	if (sources.length === 0) continue;
	const missing = sources.filter((s) => !existsSync(join(ROOT, s)));
	if (missing.length > 0) {
		problems["missing sources"].push(`${page.path}: ${missing.join(", ")}`);
	}
	const verified = str(fm, "verified");
	if (!verified || !commitExists(verified)) {
		problems.frontmatter.push(
			`${page.path}: verified "${verified}" is not a commit`,
		);
		continue;
	}
	const present = sources.filter((s) => !missing.includes(s));
	if (present.length === 0) continue;
	const commits = git([
		"log",
		"--format=%h %s",
		`${verified}..HEAD`,
		"--",
		...present,
	]);
	if (commits) {
		const lines = commits.split("\n");
		const shown = lines.slice(0, 3).map((l) => `      ${l}`);
		if (lines.length > 3) shown.push(`      … ${lines.length - 3} more`);
		problems.stale.push(
			`${page.path} (${lines.length} commits)\n${shown.join("\n")}`,
		);
	}
}

for (const page of pages) {
	if (!ROOTS.has(page.name) && !inbound.has(page.name)) {
		problems.orphans.push(page.path);
	}
}

const args = new Set(process.argv.slice(2));
const total = Object.values(problems).reduce((n, items) => n + items.length, 0);

if (args.has("--summary")) {
	if (total > 0) {
		const parts = Object.entries(problems)
			.filter(([, items]) => items.length > 0)
			.map(([kind, items]) => `${items.length} ${kind}`);
		console.log(
			`Knowledge vault (vlm-knowledge/): ${parts.join(", ")}. Run \`pnpm kb:check\` for details, /kb-lint to fix.`,
		);
	}
} else {
	console.log(`${pages.length} pages checked in vlm-knowledge/`);
	for (const [kind, items] of Object.entries(problems)) {
		if (items.length === 0) continue;
		console.log(`\n${kind} (${items.length}):`);
		for (const item of items) console.log(`  ${item}`);
	}
	if (total === 0) console.log("All good.");
}

if (args.has("--strict") && total > 0) process.exit(1);
