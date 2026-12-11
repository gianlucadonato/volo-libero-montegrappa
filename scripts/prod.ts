/**
 * Runs a package script against the production database from your machine:
 *   pnpm prod tsx scripts/newXcEdition.ts
 *   pnpm prod db:deploy
 *   pnpm prod db:studio
 *
 * PRODUCTION_DATABASE_URL (in .env) uses the `ssh:` form of scripts/tunnel.ts, so the
 * database stays private: a tunnel is opened for the run and closed afterwards,
 * even if the script fails or is stopped with Ctrl+C.
 *   PRODUCTION_DATABASE_URL=postgresql://postgres:<pwd>@ssh:root@168.119.245.243/<db-host>:5432/vlm-db
 * The script gets DATABASE_URL pointed at the tunnel. Neither `tsx --env-file`
 * nor dotenv override a variable that is already set, so .env cannot put the
 * local DATABASE_URL back, and your local setup is untouched.
 *
 * Asks for confirmation first; --yes skips it (e.g. in a script you've already checked).
 *
 * `pnpm preview <script>` is the same command aimed at the preview environment's
 * database (PREVIEW_DATABASE_URL, a plain Neon URL), e.g. `pnpm preview db:deploy`
 * after pushing a branch with a new migration to `preview`.
 */
import { spawn } from "node:child_process";
import { confirm } from "@inquirer/prompts";
import { DATABASE_URL_VARS } from "./databases";
import { openTarget, redact } from "./tunnel";

// The dev server and builds must never point at production; db:sync manages its
// own source and target; `prisma migrate dev` may offer to reset the database.
const BLOCKED = [
	"dev",
	"dev:turbo",
	"build",
	"start",
	"db:sync",
	"db:migrate",
	"prod",
	"preview",
];

const TARGETS = {
	production: { command: "prod", urlVar: DATABASE_URL_VARS.production },
	preview: { command: "preview", urlVar: DATABASE_URL_VARS.preview },
} as const;

const args = process.argv.slice(2);
const yes = args.includes("--yes");
const targetName = args.includes("--target=preview") ? "preview" : "production";
const { command, urlVar } = TARGETS[targetName];
const [script, ...rest] = args.filter(
	(arg) => arg !== "--yes" && !arg.startsWith("--target="),
);
const fail = (message: string): never => {
	console.error(`\n✗ ${message}`);
	process.exit(1);
};

async function main() {
	if (!script) {
		fail(
			`Usage: pnpm ${command} <script> [args...]   e.g. pnpm ${command} tsx scripts/newXcEdition.ts`,
		);
	}
	if (BLOCKED.includes(script)) {
		fail(`"${script}" can't run against ${targetName} with pnpm ${command}`);
	}
	const url = process.env[urlVar];
	if (!url) {
		fail(`${urlVar} is not set in .env (see the README)`);
		return;
	}

	console.log(
		`\nScript: pnpm ${[script, ...rest].join(" ")}\nTarget: ${redact(url)}`,
	);
	// Ctrl+C or a closed stdin (no terminal) rejects the prompt: treat it as a no.
	const ok =
		yes ||
		(await confirm({
			message: `Run it against ${targetName.toUpperCase()}?`,
			default: false,
		}).catch(() => false));
	if (!ok) fail("aborted");

	const target = await openTarget(url, targetName);
	// Ctrl+C reaches the child too. Outlive it, so the tunnel is still closed below.
	const ignore = () => {};
	process.on("SIGINT", ignore);
	process.on("SIGTERM", ignore);
	let code = 1;
	try {
		code = await new Promise<number>((resolve) => {
			const child = spawn("pnpm", ["run", script, ...rest], {
				stdio: "inherit",
				env: { ...process.env, DATABASE_URL: target.url },
			});
			child.on("exit", (c, signal) => resolve(c ?? (signal ? 1 : 0)));
			child.on("error", () => resolve(1));
		});
	} finally {
		await target.close();
	}
	process.exit(code);
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
