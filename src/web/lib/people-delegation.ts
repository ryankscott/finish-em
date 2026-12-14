import {
	addBusinessDays,
	differenceInCalendarDays,
	format,
	parseISO,
} from "date-fns";

import type { Person, Task } from "@/server/types";

export const FOLLOW_UP_WORKDAYS = 3;

/** The default check-in date: a few working days out, so weekends never count. */
export function defaultFollowUp(today: Date): string {
	return format(addBusinessDays(today, FOLLOW_UP_WORKDAYS), "yyyy-MM-dd");
}

export function daysSince(iso: string | null, today: Date): number | null {
	return iso ? differenceInCalendarDays(today, parseISO(iso)) : null;
}

export function isFollowUpDue(
	task: Pick<Task, "delegateStatus" | "followUpAt">,
	today: Date,
): boolean {
	if (task.delegateStatus !== "delegated" || !task.followUpAt) return false;
	return task.followUpAt.slice(0, 10) <= format(today, "yyyy-MM-dd");
}

/** A short message to paste into Slack or email. Ryan sends it himself. */
export function nudgeMessage(
	person: Pick<Person, "name">,
	task: Pick<Task, "title">,
): string {
	const first = person.name.trim().split(/\s+/)[0] || person.name;
	return `Hi ${first}, how is "${task.title.trim()}" going? Is there anything you need from me?`;
}

/** Notes with a "Done when" line added, so the handoff says what finished means. */
export function appendDoneWhen(notes: string, doneWhen: string): string {
	const body = doneWhen.trim();
	if (!body) return notes;
	const line = `Done when: ${body}`;
	return notes.trim() ? `${notes.trimEnd()}\n\n${line}` : line;
}

export function findPerson(people: Person[], name: string): Person | undefined {
	const key = name.trim().toLowerCase();
	return people.find((p) => p.name.toLowerCase() === key);
}
