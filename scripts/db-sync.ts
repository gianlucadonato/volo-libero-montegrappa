/**
 * Database sync/dump/restore CLI.
 *
 * Copies a PostgreSQL database into another, or performs just one half of that
 * (dump only / restore only). Source and target are named databases, each
 * mapped to the .env variable holding its URL (scripts/databases.ts):
 *   production  PRODUCTION_DATABASE_URL
 *   preview     PREVIEW_DATABASE_URL
 *   local       LOCAL_DATABASE_URL
 *
 * A URL whose host is `ssh:<user@server>/<db-host>` is reached through an SSH
 * tunnel (scripts/tunnel.ts), so the database never has to be exposed:
 *   PRODUCTION_DATABASE_URL=postgresql://postgres:<pwd>@ssh:root@168.119.245.243/<db-host>:5432/vlm-db
 *
 * `pnpm db:sync` defaults to production → local; append flags after it. A
 * repeated flag overrides the earlier one (`pnpm db:sync --db-sync-to=preview`).
 *
 * Flags:
 *   --db-sync-from=<name>      Source database.
 *   --db-sync-to=<name>        Target database. Never production, and preview
 *                              never receives production data.
 *   (none else)                Full sync: dump the source into the target
 *                              (uses a temp dump that is deleted afterwards).
 *   --saveDump                 Full sync, but keep the dump as ./dump.pgdump.
 *   --onlyDump                 Dump the source to ./dump.pgdump; no restore
 *                              (target not required).
 *   --fromDumpFile <path>      Restore an existing dump file into the target;
 *   --fromDumpFile=<path>      no dump step (source not required).
 *
 * Examples:
 *   pnpm db:sync
 *   pnpm db:sync --saveDump
 *   pnpm db:sync --onlyDump
 *   pnpm db:sync --fromDumpFile ./dump.pgdump
 *
 * Note: dump files are PostgreSQL custom-format archives (pg_dump/pg_restore
 * must be available on PATH). Both --saveDump and --onlyDump write a fixed
 * ./dump.pgdump, overwriting any existing one.
 */
import { confirm } from "@inquirer/prompts";
import { dumpDatabase, restoreDatabase, syncDatabase } from "@/actions/db-sync";
import {
	DATABASE_NAMES,
	DATABASE_URL_VARS,
	type DatabaseName,
	isDatabaseName,
} from "./databases";
import { openTarget, redact, type Target } from "./tunnel";

const fail = (message: string): never => {
	console.error(`\n❌  ERROR: ${message}`);
	process.exit(1);
};

/**
 * Reads the value of a `--flag <value>` / `--flag=<value>` argument. The last
 * occurrence wins, so flags appended to `pnpm db:sync` override its defaults.
 */
function getFlagValue(name: string): string | undefined {
	const argv = process.argv;
	for (let i = argv.length - 1; i >= 0; i--) {
		const arg = argv[i];
		if (arg.startsWith(`${name}=`)) return arg.slice(name.length + 1);
		if (arg === name) {
			const value = argv[i + 1];
			return value && !value.startsWith("--") ? value : undefined;
		}
	}
	return undefined;
}

type Database = { name: DatabaseName; url: string };

/** Resolves a --db-sync-from / --db-sync-to flag to a named database and its URL. */
function readDatabase(
	flag: "--db-sync-from" | "--db-sync-to",
): Database | undefined {
	const name = getFlagValue(flag);
	if (!name) return undefined;
	if (!isDatabaseName(name)) {
		return fail(`${flag}=${name} is not one of: ${DATABASE_NAMES.join(", ")}.`);
	}
	const urlVar = DATABASE_URL_VARS[name];
	const url = process.env[urlVar];
	if (!url)
		return fail(`${flag}=${name} needs ${urlVar}, which is not set in .env.`);
	return { name, url };
}

const FROM = readDatabase("--db-sync-from");
const TO = readDatabase("--db-sync-to");
const SAVE_DUMP = process.argv.includes("--saveDump");
const ONLY_DUMP = process.argv.includes("--onlyDump");
const FROM_DUMP_FILE = getFlagValue("--fromDumpFile");

// Production is only ever read from. Preview lives on a third party (Neon), so
// it must never receive member data from production.
if (!ONLY_DUMP && TO) {
	if (TO.name === "production") fail("production can never be a sync target.");
	if (!FROM_DUMP_FILE && FROM?.name === TO.name) {
		fail(`source and target are both ${TO.name}.`);
	}
	if (!FROM_DUMP_FILE && FROM?.name === "production" && TO.name === "preview") {
		fail("production data must never be copied to preview.");
	}
}

const describe = (db: Database) => `${db.name} (${redact(db.url)})`;

async function confirmDeployedEnv(): Promise<void> {
	if (!FROM) fail("--db-sync-from is not set.");
	if (!TO) fail("--db-sync-to is not set.");
	console.warn(
		`\n⚠️  WARNING\nSource: ${describe(FROM as Database)}\nTarget: ${describe(TO as Database)}\n\nThe target database will be overwritten.`,
	);
	const proceed = await confirm({
		message: "Continue?",
		default: true,
	});
	if (!proceed) {
		console.log("Aborted.");
		process.exit(0);
	}
}

async function confirmDumpEnv(): Promise<void> {
	if (!FROM) fail("--db-sync-from is not set — nothing to dump.");
	console.log(`\nDumping from ${describe(FROM as Database)}`);
	const proceed = await confirm({
		message: "Continue?",
		default: true,
	});
	if (!proceed) {
		console.log("Aborted.");
		process.exit(0);
	}
}

async function confirmRestoreEnv(dumpFilePath: string): Promise<void> {
	if (!TO) fail("--db-sync-to is not set — nowhere to restore.");
	console.warn(
		`\n⚠️  WARNING\nRestoring dump file "${dumpFilePath}"\ninto ${describe(TO as Database)}\n\nThe target database will be overwritten.`,
	);
	const proceed = await confirm({
		message: "Continue?",
		default: true,
	});
	if (!proceed) {
		console.log("Aborted.");
		process.exit(0);
	}
}

function reportResult(result: {
	success: boolean;
	data?: string;
	message?: string;
}): void {
	if (!result.success) {
		console.error(`\n❌  ${result.message}`);
		// Not process.exit(): the tunnels still have to be closed by main().
		process.exitCode = 1;
		return;
	}
	console.log(`\n✅  ${result.data}`);
}

// Tunnels opened for `ssh:` URLs, closed once the run is over.
const opened: Target[] = [];

async function resolveUrl(db: Database | undefined): Promise<string> {
	// The confirm* functions exit when the database they need is missing.
	const { name, url } = db as Database;
	const target = await openTarget(url, name);
	opened.push(target);
	return target.url;
}

async function run() {
	if (ONLY_DUMP) {
		await confirmDumpEnv();
		const from = await resolveUrl(FROM);
		reportResult(await dumpDatabase(from));
		return;
	}

	if (FROM_DUMP_FILE) {
		await confirmRestoreEnv(FROM_DUMP_FILE);
		const to = await resolveUrl(TO);
		reportResult(await restoreDatabase(to, FROM_DUMP_FILE));
		return;
	}

	await confirmDeployedEnv();
	const from = await resolveUrl(FROM);
	const to = await resolveUrl(TO);
	reportResult(await syncDatabase(from, to, { saveDump: SAVE_DUMP }));
}

async function main() {
	try {
		await run();
	} finally {
		for (const target of opened) await target.close();
	}
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
