import { DELEGATE_AGENT_LABELS } from "@/lib/delegate-result";
import type { Person, Task } from "@/server/types";
import { isFollowUpDue } from "./people-delegation";

export type WaitingSection = "nudge" | "review" | "progress";

export const SECTION_TITLES: Record<WaitingSection, string> = {
	nudge: "Nudge today",
	review: "Ready to review",
	progress: "In progress",
};

const ORDER: WaitingSection[] = ["nudge", "review", "progress"];

export function waitingSection(task: Task, today: Date): WaitingSection {
	if (task.delegateStatus === "review") return "review";
	return isFollowUpDue(task, today) ? "nudge" : "progress";
}

export function delegateName(task: Task, people: Person[]): string {
	if (task.delegateAgent) return DELEGATE_AGENT_LABELS[task.delegateAgent];
	return people.find((p) => p.id === task.delegatePersonId)?.name ?? "Someone";
}

/**
 * Orders delegated tasks for the Waiting on view: by section (nudge, review,
 * in progress), then by person, then by follow-up date. Labels mark the first
 * task of each section-and-person group, for TaskListView's sectionLabels.
 */
export function groupWaiting(tasks: Task[], people: Person[], today: Date) {
	const counts: Record<WaitingSection, number> = {
		nudge: 0,
		review: 0,
		progress: 0,
	};
	const rows = tasks
		.filter((t) => t.delegateStatus && t.status === "open")
		.map((task) => {
			const section = waitingSection(task, today);
			counts[section] += 1;
			return { task, section, name: delegateName(task, people) };
		})
		.sort(
			(a, b) =>
				ORDER.indexOf(a.section) - ORDER.indexOf(b.section) ||
				a.name.localeCompare(b.name) ||
				(a.task.followUpAt ?? "9").localeCompare(b.task.followUpAt ?? "9") ||
				a.task.id - b.task.id,
		);

	const labels = new Map<number, string>();
	let last = "";
	for (const row of rows) {
		const key = `${row.section}|${row.name}`;
		if (key !== last)
			labels.set(row.task.id, `${SECTION_TITLES[row.section]} · ${row.name}`);
		last = key;
	}
	return { tasks: rows.map((r) => r.task), labels, counts };
}
