import { formatDateLabel } from "@/lib/datetime";
import type { ParseTaskCreateResult } from "@/lib/parsing/parse-task-create-input";
import type { Project } from "@/server/types";
import { formatMinutes } from "./day-plan";

export type ParsedChip = { key: string; label: string; tone?: "p1" };

const PRIORITY = ["", "Urgent", "High", "Normal", "Low"];

/** What quick add understood from the typed tokens, shown before saving. */
export function parsedChips(
	parsed: ParseTaskCreateResult | null,
	projects: Project[],
): ParsedChip[] {
	if (!parsed?.usedTokens) return [];
	const input = parsed.input;
	const chips: ParsedChip[] = [];
	if (input.projectId !== undefined) {
		const project = projects.find((p) => p.id === input.projectId);
		if (project) chips.push({ key: "project", label: project.name });
	}
	if (input.scheduledAt)
		chips.push({
			key: "scheduled",
			label: `Scheduled ${formatDateLabel(input.scheduledAt)}`,
		});
	if (input.dueAt)
		chips.push({ key: "due", label: `Due ${formatDateLabel(input.dueAt)}` });
	if (input.priority)
		chips.push({
			key: "priority",
			label: `P${input.priority} ${PRIORITY[input.priority]}`,
			tone: input.priority === 1 ? "p1" : undefined,
		});
	if (input.estimateMinutes)
		chips.push({
			key: "estimate",
			label: formatMinutes(input.estimateMinutes),
		});
	if (input.recurrencePreset)
		chips.push({ key: "repeat", label: `Repeats ${input.recurrencePreset}` });
	for (const error of parsed.errors)
		chips.push({ key: `error-${error}`, label: error, tone: "p1" });
	return chips;
}
