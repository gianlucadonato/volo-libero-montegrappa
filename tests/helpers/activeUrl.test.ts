import { expect, it } from "vitest";
import activeUrl from "@/helpers/activeUrl";

const urls = ["/", "/news", "/admin", "/admin/users", "/xc"];

it.each([
	["/", "/"],
	["/news", "/news"],
	["/news/some-article", "/news"],
	["/admin", "/admin"],
	["/admin/users/42", "/admin/users"],
	["/xcontest", undefined],
	["/login", undefined],
])("on %s the active link is %s", (pathname, expected) => {
	expect(activeUrl(pathname, urls)).toBe(expected);
});
