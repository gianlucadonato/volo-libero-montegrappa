import { createRequire } from "node:module";
import { expect, it } from "vitest";

const require = createRequire(import.meta.url);

/** The @radix-ui/react-dialog file that `dependent` loads. */
const dialogUsedBy = (dependent: string) =>
	createRequire(require.resolve(dependent)).resolve("@radix-ui/react-dialog");

/**
 * On phones `components/ui/modal.tsx` puts our DialogTitle (from `radix-ui`)
 * inside a vaul drawer. With two copies of react-dialog installed they don't
 * share a React context, and every modal crashes there, sign-in included. If a
 * dependency update breaks this, dedupe react-dialog in pnpm-lock.yaml.
 */
it("shares one react-dialog between radix-ui and vaul", () => {
	expect(dialogUsedBy("vaul")).toBe(dialogUsedBy("radix-ui"));
});
