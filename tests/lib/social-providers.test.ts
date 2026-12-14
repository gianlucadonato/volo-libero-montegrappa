import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const env = vi.hoisted(() => ({}) as Record<string, string | undefined>);
vi.mock("@/env", () => ({ env }));

async function load() {
	vi.resetModules();
	return import("@/lib/social-providers");
}

describe("social providers", () => {
	it("offers nothing when Google has no credentials", async () => {
		env.GOOGLE_CLIENT_ID = undefined;
		env.GOOGLE_CLIENT_SECRET = undefined;
		const { enabledSocialProviders, socialProvidersConfig } = await load();
		expect(enabledSocialProviders()).toEqual([]);
		expect(socialProvidersConfig()).toEqual({});
	});

	it("needs both the client id and the secret", async () => {
		env.GOOGLE_CLIENT_ID = "id";
		env.GOOGLE_CLIENT_SECRET = undefined;
		const { enabledSocialProviders } = await load();
		expect(enabledSocialProviders()).toEqual([]);
	});

	it("maps Google's profile to the stored first and last name", async () => {
		env.GOOGLE_CLIENT_ID = "id";
		env.GOOGLE_CLIENT_SECRET = "secret";
		const { enabledSocialProviders, socialProvidersConfig } = await load();
		expect(enabledSocialProviders()).toEqual(["google"]);
		// Typed as "options or a function returning them"; here it is options.
		const google = socialProvidersConfig().google as unknown as {
			mapProfileToUser: (profile: Record<string, unknown>) => unknown;
		};
		const map = google.mapProfileToUser;
		expect(map({ given_name: "Maria", family_name: "De Rossi" })).toEqual({
			firstName: "Maria",
			lastName: "De Rossi",
		});
		// Never undefined: the columns are not nullable.
		expect(map({})).toEqual({ firstName: "", lastName: "" });
	});
});
