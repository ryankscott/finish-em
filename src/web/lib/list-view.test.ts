import { describe, expect, it } from "bun:test";
import type { ListColumn, Project, Task } from "@/server/types";
import {
	buildColumns,
	cellLabel,
	customKey,
	DEFAULT_PREFS,
	filterTasks,
	groupTasks,
	indexValues,
	parseCardSort,
	parsePrefs,
	parseViewMode,
	sortTasks,
} from "./list-view";

const projects = [
	{ id: 1, name: "Work", emoji: null },
	{ id: 2, name: "Home", emoji: "🏠" },
] as Project[];
const energy: ListColumn = {
	id: 7,
	name: "Energy",
	type: "select",
	options: ["High", "Medium", "Low"],
	position: 0,
	createdAt: "",
	updatedAt: "",
};
const task = (id: number, over: Partial<Task>) =>
	({
		id,
		title: `T${id}`,
		projectId: 1,
		priority: 4,
		dueAt: null,
		status: "open",
		...over,
	}) as Task;

const tasks = [
	task(1, {
		title: "Book dentist",
		priority: 2,
		dueAt: "2026-12-20T09:00:00Z",
	}),
	task(2, { title: "Write plan", priority: 1, projectId: 2 }),
	task(3, {
		title: "Call electrician",
		priority: 3,
		dueAt: "2026-12-10T09:00:00Z",
	}),
];
const cols = buildColumns(projects, [energy]);
const col = (key: string) => cols.find((c) => c.key === key);
const values = indexValues([
	{ taskId: 1, columnId: 7, value: "Low" },
	{ taskId: 2, columnId: 7, value: "High" },
]);

describe("list view helpers", () => {
	it("labels select cells and custom values", () => {
		expect(cellLabel(tasks[1], col("projectId")!, values)).toBe("🏠 Home");
		expect(cellLabel(tasks[0], col(customKey(7))!, values)).toBe("Low");
	});

	it("sorts with empties last in both directions", () => {
		const due = col("dueAt");
		expect(sortTasks(tasks, due, 1, values).map((t) => t.id)).toEqual([
			3, 1, 2,
		]);
		expect(sortTasks(tasks, due, -1, values).map((t) => t.id)).toEqual([
			1, 3, 2,
		]);
	});

	it("sorts priority numerically and select columns by option order", () => {
		expect(
			sortTasks(tasks, col("priority"), 1, values).map((t) => t.id),
		).toEqual([2, 1, 3]);
		expect(
			sortTasks(tasks, col(customKey(7)), 1, values).map((t) => t.id),
		).toEqual([2, 1, 3]);
	});

	it("filters across visible labels", () => {
		expect(filterTasks(tasks, cols, values, "home").map((t) => t.id)).toEqual([
			2,
		]);
		expect(filterTasks(tasks, cols, values, "  ").length).toBe(3);
	});

	it("groups in option order with None last", () => {
		const groups = groupTasks(tasks, "priority", cols, values);
		expect(groups.map((g) => g.label)).toEqual(["P1", "P2", "P3"]);
		expect(groupTasks(tasks, "", cols, values)).toHaveLength(1);
	});

	it("falls back to defaults on bad prefs", () => {
		expect(parsePrefs("not json")).toEqual(DEFAULT_PREFS);
		expect(
			parsePrefs('{"group":"nope","sort":{"key":"title","dir":-1}}'),
		).toMatchObject({
			group: "",
			sort: { key: "title", dir: -1 },
		});
	});

	it("defaults the view mode to cards", () => {
		expect(parseViewMode("list")).toBe("list");
		expect(parseViewMode(null)).toBe("cards");
		expect(parseViewMode("grid")).toBe("cards");
	});

	it("defaults the card sort to due date, newest first", () => {
		expect(parseCardSort(null)).toEqual({ key: "dueAt", dir: -1 });
		expect(parseCardSort('{"key":"priority","dir":1}')).toEqual({
			key: "priority",
			dir: 1,
		});
		expect(parseCardSort('{"key":"notes","dir":1}')).toEqual({
			key: "dueAt",
			dir: -1,
		});
	});
});
