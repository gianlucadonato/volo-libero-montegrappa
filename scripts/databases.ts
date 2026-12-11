/**
 * The databases the local scripts can reach, and the .env variable holding the
 * connection URL of each. Shared by `pnpm prod` / `pnpm preview` and `pnpm db:sync`.
 * A URL may use the `ssh:` form of scripts/tunnel.ts.
 */
export const DATABASE_URL_VARS = {
	production: "PRODUCTION_DATABASE_URL",
	preview: "PREVIEW_DATABASE_URL",
	local: "LOCAL_DATABASE_URL",
} as const;

export type DatabaseName = keyof typeof DATABASE_URL_VARS;

export const DATABASE_NAMES = Object.keys(DATABASE_URL_VARS) as DatabaseName[];

export function isDatabaseName(value: string): value is DatabaseName {
	return Object.hasOwn(DATABASE_URL_VARS, value);
}
