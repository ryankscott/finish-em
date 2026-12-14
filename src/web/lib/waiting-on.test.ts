import { describe, expect, test } from "bun:test";

import type { Person, Task } from "@/server/types";
import { groupWaiting } from "./waiting-on";

const today = new Date(2026, 11, 14);
const people = [
	{ id: 1, name: "Sam Patel" },
	{ id: 2, name: "Alex Kim" },
] as Person[];

const task = (id: number, over: Partial<Task>): Task =>
	({
		id,
		status: "open",
		delegateStatus: "delegated",
		delegateAgent: null,
		delegatePersonId: null,
		followUpAt: null,
		...over,
	}) as Task;

describe("groupWaiting", () => {
	test("orders by section, then person, then follow-up, with group labels", () => {
		const { tasks, labels, counts } = groupWaiting(
			[
				task(1, { delegatePersonId: 1, followUpAt: "2026-12-20" }),
				task(2, { delegatePersonId: 1, followUpAt: "2026-12-10" }),
				task(3, { delegatePersonId: 2, delegateStatus: "review" }),
				task(4, { delegateAgent: "codex", followUpAt: "2026-12-14" }),
				task(5, { delegatePersonId: 2, followUpAt: "2026-12-18" }),
				task(6, { delegatePersonId: 1, followUpAt: "2026-12-16" }),
				task(7, { delegateStatus: null }),
				task(8, { delegatePersonId: 1, status: "completed" }),
			],
			people,
			today,
		);
		expect(tasks.map((t) => t.id)).toEqual([4, 2, 3, 5, 6, 1]);
		expect([...labels.entries()]).toEqual([
			[4, "Nudge today · Codex"],
			[2, "Nudge today · Sam Patel"],
			[3, "Ready to review · Alex Kim"],
			[5, "In progress · Alex Kim"],
			[6, "In progress · Sam Patel"],
		]);
		expect(counts).toEqual({ nudge: 2, review: 1, progress: 3 });
	});
});
