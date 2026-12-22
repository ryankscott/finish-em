import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Columns3, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { fromDateInputValue, isOverdueDueDate } from "@/lib/datetime";
import type { ListColumnType, Task } from "@/server/types";
import type { UndoRecord } from "@/shared/undo";
import { snapshotTaskFields } from "@/shared/undo";

import { api } from "../lib/api";
import { cn } from "../lib/cn";
import {
	buildColumns,
	type ColumnDef,
	cellLabel,
	cellValue,
	filterTasks,
	type GroupKey,
	groupTasks,
	indexValues,
	type ListPrefs,
	parsePrefs,
	sortTasks,
} from "../lib/list-view";
import { useProjects } from "../lib/queries";
import { useTaskHotkeys } from "../lib/task-hotkeys";
import { recordUndo, useUndo } from "../lib/undo";
import { useUi } from "../state/ui";
import { LinkPickerDialog } from "./LinkPickerDialog";

const PREFS_KEY = "finish-em:list-view";
const columnsKey = ["tasks", "list-columns"] as const;
const valuesKey = ["tasks", "list-values"] as const;

function loadPrefs(): ListPrefs {
	try {
		return parsePrefs(localStorage.getItem(PREFS_KEY));
	} catch {
		return parsePrefs(null);
	}
}

const control =
	"h-10 md:h-9 rounded-xl border border-border bg-surface-raised px-3 text-sm focus-visible:outline-2 focus-visible:outline-accent";

/**
 * The list (table) presentation of a set of tasks: sort, filter, group, custom
 * columns, inline and bulk edit. Each view decides which tasks it passes in.
 */
export function TaskTable({
	tasks,
	disableOpenLink = false,
	emptyMessage = "No tasks",
}: {
	tasks: Task[];
	emptyMessage?: string;
	/** Leaves `o` to the page, e.g. to open a project's own links. */
	disableOpenLink?: boolean;
}) {
	const queryClient = useQueryClient();
	const { openTaskEditor } = useUi();
	const { undoLast } = useUndo();
	const [prefs, setPrefs] = useState<ListPrefs>(loadPrefs);
	const [query, setQuery] = useState("");
	const [selected, setSelected] = useState<Set<number>>(new Set());
	const [editing, setEditing] = useState<{ id: number; key: string } | null>(
		null,
	);

	useEffect(() => {
		try {
			localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
		} catch {}
	}, [prefs]);

	const { data: projects = [] } = useProjects();
	const { data: customColumns = [] } = useQuery({
		queryKey: columnsKey,
		queryFn: () => api.listColumns(),
	});
	const { data: fieldValues = [] } = useQuery({
		queryKey: valuesKey,
		queryFn: () => api.listFieldValues(),
	});

	const columns = useMemo(
		() => buildColumns(projects, customColumns),
		[projects, customColumns],
	);
	const visible = columns.filter((c) => !prefs.hidden.includes(c.key));
	const values = useMemo(() => indexValues(fieldValues), [fieldValues]);
	const sortCol = columns.find((c) => c.key === prefs.sort.key);
	const shown = sortTasks(
		filterTasks(tasks, visible, values, query),
		sortCol,
		prefs.sort.dir,
		values,
	);
	const groups = groupTasks(shown, prefs.group, columns, values);
	const byId = new Map(tasks.map((t) => [t.id, t]));
	const selectedTasks = [...selected]
		.map((id) => byId.get(id))
		.filter((t): t is Task => Boolean(t));
	const ordered = groups.flatMap((g) => g.tasks);
	const [cursor, setCursor] = useState(0);
	const [keyboardActive, setKeyboardActive] = useState(false);
	const cursorIndex = Math.min(cursor, Math.max(0, ordered.length - 1));
	const cursorTask = ordered[cursorIndex] as Task | undefined;
	const bodyRef = useRef<HTMLTableSectionElement>(null);
	const allSelected =
		shown.length > 0 && shown.every((t) => selected.has(t.id));

	const refresh = () => queryClient.invalidateQueries({ queryKey: ["tasks"] });

	async function run(label: string, fn: () => Promise<UndoRecord[]>) {
		try {
			const records = await fn();
			if (records.length === 1) recordUndo(records[0]);
			else if (records.length > 1)
				recordUndo({ kind: "batch", label, records });
			if (records.length) {
				toast.success(label, {
					action: { label: "Undo", onClick: () => void undoLast() },
				});
			}
		} catch (error) {
			toast.error(error instanceof Error ? error.message : String(error));
		} finally {
			await refresh();
		}
	}

	/** Apply one column value to many tasks, built-in or custom. */
	function setValue(targets: Task[], col: ColumnDef, raw: string) {
		const changed = targets.filter((t) => cellValue(t, col, values) !== raw);
		if (!changed.length) return;
		const label =
			changed.length === 1
				? `Updated "${changed[0].title}"`
				: `Updated ${col.name} on ${changed.length} tasks`;
		void run(label, async () => {
			if (col.custom) {
				const columnId = col.custom.id;
				const before = changed.map((t) => ({
					taskId: t.id,
					value: cellValue(t, col, values),
				}));
				await api.setFieldValues({
					taskIds: changed.map((t) => t.id),
					columnId,
					value: raw,
				});
				return [{ kind: "field_set", label: col.name, columnId, before }];
			}
			const input = taskPatch(col, raw);
			if (!input) return [];
			await Promise.all(changed.map((t) => api.updateTask(t.id, input)));
			return changed.map(
				(t): UndoRecord => ({
					kind: "task_update",
					taskId: t.id,
					label: t.title,
					before: snapshotTaskFields(t),
				}),
			);
		});
	}

	function bulkComplete() {
		const open = selectedTasks.filter((t) => t.status !== "completed");
		setSelected(new Set());
		void run(`Completed ${open.length} tasks`, async () => {
			await Promise.all(open.map((t) => api.completeTask(t.id)));
			return open.map(
				(t): UndoRecord => ({
					kind: "task_complete",
					taskId: t.id,
					label: t.title,
				}),
			);
		});
	}

	function bulkDelete() {
		const targets = selectedTasks;
		setSelected(new Set());
		void run(`Deleted ${targets.length} tasks`, async () => {
			await Promise.all(targets.map((t) => api.deleteTask(t.id)));
			return targets.map(
				(t): UndoRecord => ({
					kind: "task_delete",
					taskId: t.id,
					label: t.title,
				}),
			);
		});
	}

	const toggle = (id: number) =>
		setSelected((prev) => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});

	const sortBy = (key: string) =>
		setPrefs((p) => ({
			...p,
			sort:
				p.sort.key === key
					? { key, dir: p.sort.dir === 1 ? -1 : 1 }
					: { key, dir: 1 },
		}));

	const { pickerLinks, closePicker } = useTaskHotkeys({
		tasks: ordered,
		index: cursorIndex,
		disableOpenLink,
		setIndex: (next) => {
			setKeyboardActive(true);
			setCursor(next);
		},
		// Ticked rows turn x and d into bulk actions, like the bar's buttons.
		overrides: {
			space: () => {
				if (cursorTask) toggle(cursorTask.id);
			},
			escape: () => {
				if (selected.size === 0) return false;
				setSelected(new Set());
			},
			...(selectedTasks.length > 0 ? { x: bulkComplete, d: bulkDelete } : {}),
		},
	});

	// biome-ignore lint/correctness/useExhaustiveDependencies: the cursor moving is the trigger
	useEffect(() => {
		if (!keyboardActive) return;
		bodyRef.current
			?.querySelector("[data-cursor]")
			?.scrollIntoView({ block: "nearest" });
	}, [cursorIndex, keyboardActive]);

	if (tasks.length === 0) {
		return (
			<div className="px-4 py-8 text-center text-sm text-muted">
				{emptyMessage}
			</div>
		);
	}

	return (
		<>
			<div className="flex flex-wrap items-center gap-2 pt-1 pb-3">
				<input
					type="search"
					value={query}
					onChange={(e) => setQuery(e.target.value)}
					placeholder="Filter tasks"
					aria-label="Filter tasks"
					className={`${control} basis-full text-base sm:basis-auto sm:flex-1 md:text-sm`}
				/>
				<select
					aria-label="Group by"
					value={prefs.group}
					onChange={(e) =>
						setPrefs((p) => ({ ...p, group: e.target.value as GroupKey }))
					}
					className={control}
				>
					<option value="">No grouping</option>
					<option value="project">Group: Project</option>
					<option value="priority">Group: Priority</option>
					<option value="status">Group: Status</option>
				</select>
				<ColumnsMenu
					columns={columns}
					hidden={prefs.hidden}
					onToggle={(key) =>
						setPrefs((p) => ({
							...p,
							hidden: p.hidden.includes(key)
								? p.hidden.filter((k) => k !== key)
								: [...p.hidden, key],
						}))
					}
					onChanged={refresh}
				/>
			</div>

			<div className="pb-6">
				<div className="overflow-x-auto rounded-xl border border-border bg-surface">
					<table className="w-full border-collapse text-sm">
						<thead>
							<tr className="bg-surface-raised text-left text-muted">
								<th className="w-10 border-b border-border px-1">
									<label className="flex size-10 cursor-pointer items-center justify-center">
										<input
											type="checkbox"
											aria-label="Select all"
											checked={allSelected}
											onChange={() =>
												setSelected(
													allSelected
														? new Set()
														: new Set(shown.map((t) => t.id)),
												)
											}
											className="size-4 accent-[var(--color-accent)]"
										/>
									</label>
								</th>
								{visible.map((col) => (
									<th
										key={col.key}
										className="whitespace-nowrap border-b border-border p-0 font-medium"
										aria-sort={
											prefs.sort.key === col.key
												? prefs.sort.dir === 1
													? "ascending"
													: "descending"
												: undefined
										}
									>
										<button
											type="button"
											onClick={() => sortBy(col.key)}
											className="flex w-full items-center gap-1 px-3 py-2.5 hover:text-foreground"
										>
											{col.name}
											{prefs.sort.key === col.key ? (
												prefs.sort.dir === 1 ? (
													<ArrowUp className="size-3.5" />
												) : (
													<ArrowDown className="size-3.5" />
												)
											) : null}
										</button>
									</th>
								))}
							</tr>
						</thead>
						<tbody ref={bodyRef}>
							{groups.map((group) => (
								<GroupRows
									key={group.label || "all"}
									label={group.label}
									span={visible.length + 1}
								>
									{group.tasks.map((task) => (
										<tr
											key={task.id}
											data-cursor={task === cursorTask || undefined}
											onPointerDown={() => {
												setKeyboardActive(false);
												setCursor(ordered.indexOf(task));
											}}
											onClick={(e) => {
												if (!isControl(e.target)) openTaskEditor(task);
											}}
											className={cn(
												"cursor-pointer",
												selected.has(task.id)
													? "bg-accent-soft"
													: keyboardActive && task === cursorTask
														? "bg-surface-raised outline-2 -outline-offset-2 outline-accent"
														: "hover:bg-surface-raised",
											)}
										>
											<td className="cursor-default border-b border-border px-1">
												<label className="flex size-10 cursor-pointer items-center justify-center">
													<input
														type="checkbox"
														aria-label={`Select ${task.title}`}
														checked={selected.has(task.id)}
														onChange={() => toggle(task.id)}
														className="size-4 accent-[var(--color-accent)]"
													/>
												</label>
											</td>
											{visible.map((col) => (
												<td
													key={col.key}
													className="h-10 whitespace-nowrap border-b border-border px-3"
												>
													{editing?.id === task.id &&
													editing.key === col.key ? (
														<CellEditor
															col={col}
															value={cellValue(task, col, values)}
															onDone={(raw) => {
																setEditing(null);
																if (raw !== null) setValue([task], col, raw);
															}}
														/>
													) : (
														<CellDisplay
															task={task}
															col={col}
															label={cellLabel(task, col, values)}
															onEdit={() =>
																setEditing({ id: task.id, key: col.key })
															}
															onOpen={() => openTaskEditor(task)}
														/>
													)}
												</td>
											))}
										</tr>
									))}
								</GroupRows>
							))}
							{shown.length === 0 ? (
								<tr>
									<td
										colSpan={visible.length + 1}
										className="px-3 py-8 text-center text-muted"
									>
										{tasks.length ? "No tasks match the filter." : emptyMessage}
									</td>
								</tr>
							) : null}
						</tbody>
					</table>
				</div>

				{selectedTasks.length > 0 ? (
					<BulkBar
						count={selectedTasks.length}
						columns={columns.filter((c) => c.editable && c.key !== "title")}
						onSet={(col, raw) => setValue(selectedTasks, col, raw)}
						onComplete={bulkComplete}
						onDelete={bulkDelete}
						onClear={() => setSelected(new Set())}
					/>
				) : null}
			</div>
			<LinkPickerDialog
				open={pickerLinks !== null}
				links={pickerLinks ?? []}
				onClose={closePicker}
			/>
		</>
	);
}

/** Clicks on a row's own controls, or the checkbox cell, don't open the task. */
function isControl(target: EventTarget): boolean {
	return (
		target instanceof Element &&
		target.closest("button, input, select, label, a, td:first-child") !== null
	);
}

function taskPatch(
	col: ColumnDef,
	raw: string,
): Parameters<typeof api.updateTask>[1] | null {
	switch (col.key) {
		case "title":
			return raw.trim() ? { title: raw.trim() } : null;
		case "projectId":
			return raw ? { projectId: Number(raw) } : null;
		case "priority":
			return raw ? { priority: Number(raw) as 1 | 2 | 3 | 4 } : null;
		case "dueAt":
			return { dueAt: fromDateInputValue(raw) };
		case "scheduledAt":
			return { scheduledAt: fromDateInputValue(raw) };
		case "estimateMinutes":
			return { estimateMinutes: raw === "" ? null : Math.round(Number(raw)) };
		default:
			return null;
	}
}

function GroupRows({
	label,
	span,
	children,
}: {
	label: string;
	span: number;
	children: React.ReactNode;
}) {
	const count = Array.isArray(children) ? children.length : 1;
	return (
		<>
			{label ? (
				<tr>
					<td
						colSpan={span}
						className="border-b border-border bg-background px-3 py-2 text-xs font-semibold"
					>
						{label} <span className="ml-1 font-normal text-muted">{count}</span>
					</td>
				</tr>
			) : null}
			{children}
		</>
	);
}

const priorityClass: Record<string, string> = {
	P1: "text-p1",
	P2: "text-p2",
	P3: "text-p3",
	P4: "text-p4",
};

function CellDisplay({
	task,
	col,
	label,
	onEdit,
	onOpen,
}: {
	task: Task;
	col: ColumnDef;
	label: string;
	onEdit: () => void;
	onOpen: () => void;
}) {
	let content: React.ReactNode = label || <span className="text-muted">–</span>;
	if (col.key === "priority") {
		content = (
			<span
				className={`rounded-full border border-current px-2 text-xs font-medium ${priorityClass[label] ?? ""}`}
			>
				{label}
			</span>
		);
	} else if (col.kind === "date" && label) {
		const overdue =
			col.key === "dueAt" &&
			task.status !== "completed" &&
			task.dueAt &&
			isOverdueDueDate(task.dueAt);
		content = (
			<span className={overdue ? "text-p1" : undefined}>
				{new Date(`${label}T00:00`).toLocaleDateString(undefined, {
					month: "short",
					day: "numeric",
				})}
			</span>
		);
	} else if (col.kind === "check") {
		content = label ? "✓" : "";
	}

	if (col.key === "title") {
		return (
			<button
				type="button"
				onClick={onOpen}
				className={`block min-h-10 w-full min-w-40 truncate text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent rounded-md ${task.status === "completed" ? "text-muted line-through" : ""}`}
			>
				{content}
			</button>
		);
	}
	// The sidebar edits every built-in field, so those cells are just part of the
	// row. It has no fields for custom columns, so those still edit in place.
	if (!col.custom) return content;
	return (
		<button
			type="button"
			onClick={onEdit}
			className="block min-h-10 w-full min-w-16 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent rounded-md"
		>
			{content}
		</button>
	);
}

/** Calls onDone with the new raw value, or null when cancelled. */
function CellEditor({
	col,
	value,
	onDone,
}: {
	col: ColumnDef;
	value: string;
	onDone: (raw: string | null) => void;
}) {
	const ref = useRef<HTMLInputElement & HTMLSelectElement>(null);
	const finished = useRef(false);
	const finish = (raw: string | null) => {
		if (finished.current) return;
		finished.current = true;
		onDone(raw);
	};
	useEffect(() => {
		ref.current?.focus();
		if (ref.current && "select" in ref.current && col.kind === "text")
			ref.current.select();
	}, [col.kind]);

	const className =
		"h-8 w-full min-w-32 rounded-lg border border-accent bg-background px-2 text-base md:text-sm";
	const keys = (e: React.KeyboardEvent<HTMLElement>) => {
		if (e.key === "Escape") finish(null);
		if (e.key === "Enter") (e.target as HTMLElement).blur();
	};

	if (col.kind === "check") {
		return (
			<input
				ref={ref}
				type="checkbox"
				defaultChecked={value !== ""}
				onChange={(e) => finish(e.target.checked ? "1" : "")}
				onBlur={() => finish(null)}
				onKeyDown={keys}
				className="size-4 accent-[var(--color-accent)]"
			/>
		);
	}
	if (col.options) {
		return (
			<select
				ref={ref}
				defaultValue={value}
				onChange={(e) => finish(e.target.value)}
				onBlur={() => finish(null)}
				onKeyDown={keys}
				className={className}
			>
				{col.custom ? <option value="">–</option> : null}
				{col.options.map((o) => (
					<option key={o.value} value={o.value}>
						{o.label}
					</option>
				))}
			</select>
		);
	}
	return (
		<input
			ref={ref}
			type={
				col.kind === "date" ? "date" : col.kind === "number" ? "number" : "text"
			}
			defaultValue={value}
			onBlur={(e) => finish(e.target.value)}
			onKeyDown={keys}
			className={className}
		/>
	);
}

function BulkBar({
	count,
	columns,
	onSet,
	onComplete,
	onDelete,
	onClear,
}: {
	count: number;
	columns: ColumnDef[];
	onSet: (col: ColumnDef, raw: string) => void;
	onComplete: () => void;
	onDelete: () => void;
	onClear: () => void;
}) {
	const [key, setKey] = useState(columns[0]?.key ?? "");
	const [draft, setDraft] = useState("");
	const col = columns.find((c) => c.key === key);

	const apply = () => {
		if (col) onSet(col, draft);
		setDraft("");
	};

	return (
		<div
			role="toolbar"
			aria-label="Bulk edit"
			className="sticky bottom-4 z-10 mx-auto mt-3 flex w-fit max-w-full flex-wrap items-center gap-2 rounded-2xl border border-accent bg-surface-raised px-3 py-2 shadow-lg"
		>
			<b className="px-1 text-sm">{count} selected</b>
			<select
				aria-label="Field to set"
				value={key}
				onChange={(e) => {
					setKey(e.target.value);
					setDraft("");
				}}
				className={control}
			>
				{columns.map((c) => (
					<option key={c.key} value={c.key}>
						{c.name}
					</option>
				))}
			</select>
			{col?.options ? (
				<select
					aria-label="New value"
					value={draft}
					onChange={(e) => setDraft(e.target.value)}
					className={control}
				>
					<option value="">{col.custom ? "Clear" : "Choose…"}</option>
					{col.options.map((o) => (
						<option key={o.value} value={o.value}>
							{o.label}
						</option>
					))}
				</select>
			) : col?.kind === "check" ? (
				<select
					aria-label="New value"
					value={draft}
					onChange={(e) => setDraft(e.target.value)}
					className={control}
				>
					<option value="">Unticked</option>
					<option value="1">Ticked</option>
				</select>
			) : (
				<input
					aria-label="New value"
					type={
						col?.kind === "date"
							? "date"
							: col?.kind === "number"
								? "number"
								: "text"
					}
					value={draft}
					onChange={(e) => setDraft(e.target.value)}
					placeholder="Empty clears"
					className={`${control} w-36 text-base md:text-sm`}
				/>
			)}
			<Button size="sm" onClick={apply}>
				Apply
			</Button>
			<Button size="sm" variant="outline" onClick={onComplete}>
				Complete
			</Button>
			<Button size="sm" variant="outline" onClick={onDelete}>
				<Trash2 className="size-3.5" /> Delete
			</Button>
			<Button
				size="sm"
				variant="ghost"
				onClick={onClear}
				aria-label="Clear selection"
			>
				<X className="size-4" />
			</Button>
		</div>
	);
}

function ColumnsMenu({
	columns,
	hidden,
	onToggle,
	onChanged,
}: {
	columns: ColumnDef[];
	hidden: string[];
	onToggle: (key: string) => void;
	onChanged: () => void;
}) {
	const [name, setName] = useState("");
	const [type, setType] = useState<ListColumnType>("text");
	const [options, setOptions] = useState("");

	async function add() {
		if (!name.trim()) return;
		try {
			await api.createColumn({
				name,
				type,
				options: type === "select" ? options.split(",") : undefined,
			});
			setName("");
			setOptions("");
			onChanged();
		} catch (error) {
			toast.error(error instanceof Error ? error.message : String(error));
		}
	}

	async function remove(col: ColumnDef) {
		if (!col.custom) return;
		await api.deleteColumn(col.custom.id);
		toast.success(`Deleted column "${col.name}"`);
		onChanged();
	}

	return (
		<Popover>
			<PopoverTrigger asChild>
				<Button variant="outline" size="sm" className="h-10 md:h-9">
					<Columns3 className="size-4" /> Columns
				</Button>
			</PopoverTrigger>
			<PopoverContent align="end" className="w-72">
				<p className="mb-1 text-xs font-medium text-muted">Show columns</p>
				{columns.map((col) => (
					<div key={col.key} className="flex items-center gap-2">
						<label className="flex min-h-9 flex-1 items-center gap-2 text-sm">
							<input
								type="checkbox"
								checked={!hidden.includes(col.key)}
								disabled={col.key === "title"}
								onChange={() => onToggle(col.key)}
								className="size-4 accent-[var(--color-accent)]"
							/>
							{col.name}
							{col.custom ? (
								<span className="text-xs text-muted">custom</span>
							) : null}
						</label>
						{col.custom ? (
							<button
								type="button"
								aria-label={`Delete column ${col.name}`}
								onClick={() => void remove(col)}
								className="text-muted hover:text-p1"
							>
								<Trash2 className="size-3.5" />
							</button>
						) : null}
					</div>
				))}
				<p className="mt-3 mb-1 text-xs font-medium text-muted">Add column</p>
				<div className="flex flex-col gap-2">
					<input
						value={name}
						onChange={(e) => setName(e.target.value)}
						placeholder="Column name"
						aria-label="Column name"
						className={`${control} text-base md:text-sm`}
					/>
					<select
						aria-label="Column type"
						value={type}
						onChange={(e) => setType(e.target.value as ListColumnType)}
						className={control}
					>
						<option value="text">Text</option>
						<option value="number">Number</option>
						<option value="select">Select</option>
						<option value="check">Checkbox</option>
					</select>
					{type === "select" ? (
						<input
							value={options}
							onChange={(e) => setOptions(e.target.value)}
							placeholder="Options, comma separated"
							aria-label="Options"
							className={`${control} text-base md:text-sm`}
						/>
					) : null}
					<Button size="sm" onClick={() => void add()}>
						Add column
					</Button>
				</div>
			</PopoverContent>
		</Popover>
	);
}
