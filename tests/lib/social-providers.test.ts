import { generateKeyPairSync, verify } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/env", () => ({ env: {} }));

import {
	enabledSocialProviders,
	signAppleClientSecret,
	splitFullName,
} from "@/lib/social-providers";

describe("splitFullName", () => {
	it("splits the first word from the rest", () => {
		expect(splitFullName("Maria De Rossi")).toEqual({
			firstName: "Maria",
			lastName: "De Rossi",
		});
	});

	it("copes with a single word, blanks and no name at all", () => {
		expect(splitFullName("  Maria  ")).toEqual({
			firstName: "Maria",
			lastName: "",
		});
		expect(splitFullName("")).toEqual({ firstName: "", lastName: "" });
		expect(splitFullName(undefined)).toEqual({ firstName: "", lastName: "" });
	});
});

describe("signAppleClientSecret", () => {
	const { privateKey, publicKey } = generateKeyPairSync("ec", {
		namedCurve: "P-256",
	});
	const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();

	function decode(part: string) {
		return JSON.parse(Buffer.from(part, "base64url").toString());
	}

	it("signs the claims Apple expects with ES256", () => {
		const jwt = signAppleClientSecret({
			teamId: "TEAM123",
			keyId: "KEY456",
			clientId: "it.vololiberomontegrappa.web",
			privateKey: pem,
			now: 1_700_000_000,
		});
		const [header, payload, signature] = jwt.split(".");

		expect(decode(header)).toEqual({ alg: "ES256", kid: "KEY456" });
		const claims = decode(payload);
		expect(claims).toMatchObject({
			iss: "TEAM123",
			sub: "it.vololiberomontegrappa.web",
			aud: "https://appleid.apple.com",
			iat: 1_700_000_000,
		});
		// Apple rejects secrets valid for more than six months.
		expect(claims.exp - claims.iat).toBeLessThanOrEqual(15_777_000);
		expect(
			verify(
				"sha256",
				Buffer.from(`${header}.${payload}`),
				{ key: publicKey, dsaEncoding: "ieee-p1363" },
				Buffer.from(signature, "base64url"),
			),
		).toBe(true);
	});

	it("accepts a key whose newlines are escaped, as env vars often hold it", () => {
		const escaped = pem.replace(/\n/g, "\\n");
		expect(() =>
			signAppleClientSecret({
				teamId: "T",
				keyId: "K",
				clientId: "C",
				privateKey: escaped,
			}),
		).not.toThrow();
	});
});

describe("enabledSocialProviders", () => {
	it("offers nothing when no credentials are set", () => {
		expect(enabledSocialProviders()).toEqual([]);
	});
});
