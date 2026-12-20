import { toDateInputValue } from "@/lib/datetime";
import type { ListColumn, Project, Task, TaskFieldValue } from "@/server/types";

export type ColumnKind = "text" | "number" | "select" | "check" | "date";

export type ColumnDef = {
	/** Built-in keys are task field names; custom ones are `c:<id>`. */
	key: string;
	name: string;
	kind: ColumnKind;
	options?: { value: string; label: string }[];
	custom?: ListColumn;
	editable: boolean;
};

export type SortState = { key: string; dir: 1 | -1 };
export type GroupKey = "" | "project" | "priority" | "status";

export function customKey(id: number) {
	return `c:${id}`;
}

export function buildColumns(
	projects: Project[],
	custom: ListColumn[],
): ColumnDef[] {
	const builtIn: ColumnDef[] = [
		{ key: "title", name: "Title", kind: "text", editable: true },
		{
			key: "projectId",
			name: "Project",
			kind: "select",
			editable: true,
			options: projects.map((p) => ({
				value: String(p.id),
				label: p.emoji ? `${p.emoji} ${p.name}` : p.name,
			})),
		},
		{
			key: "priority",
			name: "Priority",
			kind: "select",
			editable: true,
			options: [1, 2, 3, 4].map((n) => ({ value: String(n), label: `P${n}` })),
		},
		{ key: "dueAt", name: "Due", kind: "date", editable: true },
		{ key: "scheduledAt", name: "Scheduled", kind: "date", editable: true },
		{
			key: "estimateMinutes",
			name: "Estimate (min)",
			kind: "number",
			editable: true,
		},
		{
			key: "status",
			name: "Status",
			kind: "select",
			editable: false,
			options: [
				{ value: "open", label: "Open" },
				{ value: "completed", label: "Done" },
			],
		},
		{ key: "createdAt", name: "Created", kind: "date", editable: false },
	];
	return [
		...builtIn,
		...custom.map(
			(c): ColumnDef => ({
				key: customKey(c.id),
				name: c.name,
				kind: c.type,
				custom: c,
				editable: true,
				options:
					c.type === "select"
						? c.options.map((o) => ({ value: o, label: o }))
						: undefined,
			}),
		),
	];
}

export const DEFAULT_HIDDEN = ["scheduledAt", "createdAt"];

export type ValueIndex = Map<string, string>;

export function indexValues(values: TaskFieldValue[]): ValueIndex {
	return new Map(values.map((v) => [`${v.taskId}:${v.columnId}`, v.value]));
}

/** The raw string value of a cell: "" when empty. Dates come back as yyyy-MM-dd. */
export function cellValue(
	task: Task,
	col: ColumnDef,
	values: ValueIndex,
): string {
	if (col.custom) return values.get(`${task.id}:${col.custom.id}`) ?? "";
	const raw = (task as unknown as Record<string, unknown>)[col.key];
	if (raw === null || raw === undefined) return "";
	if (col.kind === "date") return toDateInputValue(String(raw));
	return String(raw);
}

/** What a person sees in a cell, used for filtering and grouping. */
export function cellLabel(
	task: Task,
	col: ColumnDef,
	values: ValueIndex,
): string {
	const v = cellValue(task, col, values);
	if (col.options) return col.options.find((o) => o.value === v)?.label ?? v;
	if (col.kind === "check") return v ? "Yes" : "";
	return v;
}

export function filterTasks(
	tasks: Task[],
	columns: ColumnDef[],
	values: ValueIndex,
	query: string,
): Task[] {
	const q = query.trim().toLowerCase();
	if (!q) return tasks;
	return tasks.filter((t) =>
		columns.some((c) => cellLabel(t, c, values).toLowerCase().includes(q)),
	);
}

/** Empty cells sort last in both directions, so blanks never crowd the top. */
export function sortTasks(
	tasks: Task[],
	col: ColumnDef | undefined,
	dir: 1 | -1,
	values: ValueIndex,
): Task[] {
	if (!col) return tasks;
	const numeric = col.kind === "number" || col.key === "priority";
	const byOption = col.options && !numeric && col.key !== "projectId";
	return [...tasks].sort((a, b) => {
		const x = cellValue(a, col, values);
		const y = cellValue(b, col, values);
		if (x === "" && y === "") return a.id - b.id;
		if (x === "") return 1;
		if (y === "") return -1;
		let cmp: number;
		if (numeric) cmp = Number(x) - Number(y);
		else if (byOption) {
			const order = col.options?.map((o) => o.value) ?? [];
			cmp = order.indexOf(x) - order.indexOf(y);
		} else
			cmp = cellLabel(a, col, values).localeCompare(
				cellLabel(b, col, values),
				undefined,
				{ numeric: true, sensitivity: "base" },
			);
		return cmp === 0 ? a.id - b.id : cmp * dir;
	});
}

export function groupTasks(
	tasks: Task[],
	group: GroupKey,
	columns: ColumnDef[],
	values: ValueIndex,
): { label: string; tasks: Task[] }[] {
	if (!group) return [{ label: "", tasks }];
	const key = group === "project" ? "projectId" : group;
	const col = columns.find((c) => c.key === key);
	if (!col) return [{ label: "", tasks }];
	const groups = new Map<string, Task[]>();
	for (const t of tasks) {
		const label = cellLabel(t, col, values) || "None";
		groups.set(label, [...(groups.get(label) ?? []), t]);
	}
	const order = col.options?.map((o) => o.label) ?? [];
	return [...groups.entries()]
		.sort(([a], [b]) => {
			const ia = order.indexOf(a);
			const ib = order.indexOf(b);
			if (ia !== -1 || ib !== -1)
				return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
			return a.localeCompare(b);
		})
		.map(([label, tasks]) => ({ label, tasks }));
}

export type ListPrefs = {
	hidden: string[];
	sort: SortState;
	group: GroupKey;
};

export const DEFAULT_PREFS: ListPrefs = {
	hidden: DEFAULT_HIDDEN,
	sort: { key: "dueAt", dir: 1 },
	group: "",
};

export function parsePrefs(raw: string | null): ListPrefs {
	if (!raw) return DEFAULT_PREFS;
	try {
		const p = JSON.parse(raw) as Partial<ListPrefs>;
		return {
			hidden: Array.isArray(p.hidden) ? p.hidden.map(String) : DEFAULT_HIDDEN,
			sort:
				p.sort &&
				typeof p.sort.key === "string" &&
				(p.sort.dir === 1 || p.sort.dir === -1)
					? p.sort
					: DEFAULT_PREFS.sort,
			group: ["", "project", "priority", "status"].includes(String(p.group))
				? (p.group as GroupKey)
				: "",
		};
	} catch {
		return DEFAULT_PREFS;
	}
}

export type ViewMode = "cards" | "list";

export function parseViewMode(raw: string | null): ViewMode {
	return raw === "list" ? "list" : "cards";
}

/** Fields the card view can sort by; the first is the default. */
export const CARD_SORT_KEYS = [
	"dueAt",
	"scheduledAt",
	"priority",
	"createdAt",
	"title",
	"projectId",
] as const;

export const DEFAULT_CARD_SORT: SortState = { key: "dueAt", dir: -1 };

export function parseCardSort(raw: string | null): SortState {
	try {
		const v = JSON.parse(raw ?? "");
		if (
			(CARD_SORT_KEYS as readonly string[]).includes(v?.key) &&
			(v.dir === 1 || v.dir === -1)
		)
			return { key: v.key, dir: v.dir };
	} catch {}
	return DEFAULT_CARD_SORT;
}
