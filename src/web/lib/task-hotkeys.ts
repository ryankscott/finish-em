import { startOfDay } from "date-fns";
import { useState } from "react";
import { toast } from "sonner";
import { ensureScheme, toDisplaySegments } from "@/lib/task-links";
import type { Task } from "@/server/types";

import type { LinkChoice } from "../components/LinkPickerDialog";
import { useUi } from "../state/ui";
import { formatMinutes } from "./day-plan";
import { type HotkeyMap, useHotkeyScope } from "./hotkeys";
import { useTaskMutations } from "./queries";

export function linksIn(task: Task): LinkChoice[] {
	return [
		...toDisplaySegments(task.title),
		...toDisplaySegments(task.notes ?? ""),
	].flatMap((s) =>
		s.type === "link" ? [{ url: s.url, displayLabel: s.displayLabel }] : [],
	);
}

/**
 * The task shortcuts every task list shares, cards and table alike, so a key
 * does the same thing whichever layout is on screen. `overrides` lets a layout
 * add keys or replace one (the table uses space to tick a row).
 */
export function useTaskHotkeys({
	tasks,
	index,
	setIndex,
	deletedView = false,
	defaultProjectId,
	disableOpenLink = false,
	overrides = {},
}: {
	tasks: Task[];
	index: number;
	setIndex: (next: number | ((i: number) => number)) => void;
	deletedView?: boolean;
	defaultProjectId?: number;
	disableOpenLink?: boolean;
	overrides?: HotkeyMap;
}) {
	const {
		completeTask,
		deleteTask,
		undeleteTask,
		updateTask,
		startTask,
		stopTask,
	} = useTaskMutations();
	const ui = useUi();
	const [pickerLinks, setPickerLinks] = useState<LinkChoice[] | null>(null);
	const selected = tasks[index] as Task | undefined;
	const last = Math.max(0, tasks.length - 1);

	const setEstimate = (minutes: number) => {
		if (!selected) return;
		updateTask.mutate(
			{
				taskId: selected.id,
				input: { estimateMinutes: minutes },
				before: selected,
			},
			{
				onSuccess: () => toast.success(`Estimated ${formatMinutes(minutes)}`),
				onError: (err) => toast.error(err.message),
			},
		);
	};

	useHotkeyScope({
		j: () => setIndex((i) => Math.min(i + 1, last)),
		arrowdown: () => setIndex((i) => Math.min(i + 1, last)),
		k: () => setIndex((i) => Math.max(i - 1, 0)),
		arrowup: () => setIndex((i) => Math.max(i - 1, 0)),
		g: () => setIndex(0),
		"shift+g": () => setIndex(last),
		x: () => {
			if (!selected) return;
			completeTask.mutate(selected, {
				onSuccess: (task) =>
					toast.success(
						task.status === "completed" ? "Task completed" : "Task reopened",
					),
				onError: (err) => toast.error(err.message),
			});
		},
		d: () => {
			if (!selected) return;
			deleteTask.mutate(selected, {
				onSuccess: () => toast.success("Task deleted"),
				onError: (err) => toast.error(err.message),
			});
		},
		u: () => {
			// Outside the Deleted view, fall through to the global undo handler.
			if (!deletedView || !selected) return false;
			undeleteTask.mutate(selected.id, {
				onSuccess: () => toast.success("Task restored"),
				onError: (err) => toast.error(err.message),
			});
		},
		e: () => {
			if (selected) ui.openTaskEditor(selected);
		},
		enter: () => {
			if (selected) ui.openTaskEditor(selected);
		},
		s: () => {
			if (selected) ui.openQuickAdd({ parentTask: selected });
		},
		a: () => {
			ui.openQuickAdd({ projectId: defaultProjectId });
		},
		c: () => {
			if (!selected) return;
			// Commit to today from any list, so capturing in the Inbox and deciding
			// to do it are one keystroke apart. updateTask appends one task without
			// touching the day's existing order, and it is already undoable.
			updateTask.mutate(
				{
					taskId: selected.id,
					input: { scheduledAt: startOfDay(new Date()).toISOString() },
					before: selected,
				},
				{
					onSuccess: () => toast.success("Committed to today"),
					onError: (err) => toast.error(err.message),
				},
			);
		},
		// Sizing a task has to be cheaper than opening the editor, or it never
		// happens and the capacity readout stays a guess.
		"shift+1": () => setEstimate(15),
		"shift+2": () => setEstimate(30),
		"shift+3": () => setEstimate(60),
		"shift+4": () => setEstimate(90),
		f: () => {
			if (!selected) return;
			const mutation = selected.startedAt ? stopTask : startTask;
			mutation.mutate(selected.id, {
				onError: (err) => toast.error(err.message),
			});
		},
		o: () => {
			if (disableOpenLink) return false;
			if (!selected) return;
			const links = linksIn(selected);
			if (links.length === 0) toast.info("No links in this task");
			else if (links.length === 1)
				window.open(ensureScheme(links[0].url), "_blank");
			else setPickerLinks(links);
		},
		...overrides,
	});

	return { pickerLinks, closePicker: () => setPickerLinks(null) };
}
