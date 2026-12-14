import { describe, expect, test } from "bun:test";
import { parseTaskCreateInput } from "@/lib/parsing/parse-task-create-input";
import type { Project } from "@/server/types";
import { parsedChips } from "./parsed-chips";

const projects = [
	{ id: 1, name: "Inbox", isInbox: true },
	{ id: 2, name: "Work", isInbox: false },
] as Project[];

describe("parsedChips", () => {
	test("plain titles produce no chips", () => {
		expect(
			parsedChips(parseTaskCreateInput("Book dentist", projects), projects),
		).toEqual([]);
	});

	test("shows priority and project from tokens", () => {
		const chips = parsedChips(
			parseTaskCreateInput("Ship docs p1 project:Work", projects),
			projects,
		).map((c) => c.key);
		expect(chips).toContain("priority");
		expect(chips).toContain("project");
	});

	test("empty input gives no chips", () => {
		expect(parsedChips(null, projects)).toEqual([]);
	});
});
