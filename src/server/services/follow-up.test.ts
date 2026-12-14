import { describe, expect, test } from "bun:test";

import { followUpRemindAt } from "./follow-up";

describe("followUpRemindAt", () => {
	test("is 9am local on the follow-up day", () => {
		expect(followUpRemindAt("2026-12-17", "America/New_York")).toBe(
			"2026-12-17T14:00:00.000Z",
		);
		expect(followUpRemindAt("2026-07-01T00:00:00.000Z", "Europe/London")).toBe(
			"2026-07-01T08:00:00.000Z",
		);
	});
});
