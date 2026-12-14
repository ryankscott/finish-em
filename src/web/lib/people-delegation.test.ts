import { describe, expect, test } from "bun:test";

import type { Person } from "@/server/types";
import {
	appendDoneWhen,
	daysSince,
	defaultFollowUp,
	findPerson,
	isFollowUpDue,
	nudgeMessage,
} from "./people-delegation";

const monday = new Date(2026, 11, 14);
const friday = new Date(2026, 11, 18);

describe("people delegation helpers", () => {
	test("follow-up skips weekends", () => {
		expect(defaultFollowUp(monday)).toBe("2026-12-17");
		expect(defaultFollowUp(friday)).toBe("2026-12-23");
	});

	test("counts days since handoff", () => {
		expect(daysSince("2026-12-08T10:00:00.000Z", monday)).toBe(6);
		expect(daysSince(null, monday)).toBeNull();
	});

	test("a follow-up is due on or after its date, only while delegated", () => {
		const due = {
			delegateStatus: "delegated" as const,
			followUpAt: "2026-12-14",
		};
		expect(isFollowUpDue(due, monday)).toBe(true);
		expect(isFollowUpDue({ ...due, followUpAt: "2026-12-15" }, monday)).toBe(
			false,
		);
		expect(isFollowUpDue({ ...due, delegateStatus: "review" }, monday)).toBe(
			false,
		);
		expect(isFollowUpDue({ ...due, followUpAt: null }, monday)).toBe(false);
	});

	test("nudge uses the first name", () => {
		expect(nudgeMessage({ name: "Sam Patel" }, { title: " Draft FAQ " })).toBe(
			'Hi Sam, how is "Draft FAQ" going? Is there anything you need from me?',
		);
	});

	test("adds a done-when line and ignores an empty one", () => {
		expect(appendDoneWhen("Old", " PR merged ")).toBe(
			"Old\n\nDone when: PR merged",
		);
		expect(appendDoneWhen("", "PR merged")).toBe("Done when: PR merged");
		expect(appendDoneWhen("Old", " ")).toBe("Old");
	});

	test("finds a person by name in any case", () => {
		const people = [{ id: 1, name: "Sam Patel" }] as Person[];
		expect(findPerson(people, " sam patel ")?.id).toBe(1);
		expect(findPerson(people, "Alex")).toBeUndefined();
	});
});
