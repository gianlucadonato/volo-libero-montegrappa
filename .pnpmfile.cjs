/**
 * pnpm install hooks.
 *
 * openapi-typescript (`pnpm gen:api-client`) builds its output with the
 * TypeScript compiler API (`ts.factory`), which TypeScript 7, the native port
 * this project uses, does not ship. It declares `typescript` as a peer, so pnpm
 * hands it the project's 7, and an override does not reach a peer. Here the
 * peer becomes a dependency of its own, on TypeScript 5. Drop this once an
 * openapi-typescript release supports TypeScript 7.
 */
function readPackage(pkg) {
	if (pkg.name === "openapi-typescript") {
		if (pkg.peerDependencies) delete pkg.peerDependencies.typescript;
		pkg.dependencies = { ...pkg.dependencies, typescript: "5.9.3" };
	}
	return pkg;
}

module.exports = { hooks: { readPackage } };
