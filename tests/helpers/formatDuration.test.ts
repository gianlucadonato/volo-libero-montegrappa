import { expect, it } from "vitest";
import formatDuration from "@/helpers/formatDuration";

it("formats seconds as a player does", () => {
	expect([0, 7, 205, 3723].map(formatDuration)).toEqual([
		"0:00",
		"0:07",
		"3:25",
		"1:02:03",
	]);
});
