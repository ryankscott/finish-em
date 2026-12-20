import { ArrowDown, ArrowUp, LayoutList, Table2 } from "lucide-react";
import { type ReactNode, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";

import { setCardSort, useCardSort } from "../lib/card-sort";
import { CARD_SORT_KEYS, type ViewMode } from "../lib/list-view";
import { setViewMode, useViewMode } from "../lib/view-mode";

const modes: { mode: ViewMode; label: string; Icon: typeof LayoutList }[] = [
	{ mode: "cards", label: "Cards", Icon: LayoutList },
	{ mode: "list", label: "List", Icon: Table2 },
];

export function ViewModeToggle() {
	const current = useViewMode();
	return (
		<fieldset
			aria-label="Layout"
			className="m-0 flex shrink-0 rounded-xl border border-border bg-surface p-0.5"
		>
			{modes.map(({ mode, label, Icon }) => (
				<button
					key={mode}
					type="button"
					aria-pressed={current === mode}
					onClick={() => setViewMode(mode)}
					className={`flex min-h-10 items-center gap-1.5 rounded-[10px] px-3 text-xs md:min-h-8 ${
						current === mode
							? "bg-surface-raised font-medium text-foreground shadow-sm"
							: "text-muted hover:text-foreground"
					}`}
				>
					<Icon className="size-3.5" />
					{label}
				</button>
			))}
		</fieldset>
	);
}

/**
 * Puts the toggle in the page title row when the view has one (ViewTitle),
 * so it costs no vertical space; otherwise it sits on its own row.
 */
const sortLabels: Record<(typeof CARD_SORT_KEYS)[number], string> = {
	dueAt: "Due date",
	scheduledAt: "Scheduled",
	priority: "Priority",
	createdAt: "Created",
	title: "Title",
	projectId: "Project",
};

export function CardSortControl() {
	const sort = useCardSort();
	const ascending = sort.dir === 1;
	return (
		<div className="flex shrink-0 items-center rounded-xl border border-border bg-surface p-0.5">
			<select
				aria-label="Sort by"
				value={sort.key}
				onChange={(e) => setCardSort({ ...sort, key: e.target.value })}
				className="min-h-10 rounded-[10px] bg-transparent pr-1 pl-2.5 text-xs text-foreground focus-visible:outline-2 focus-visible:outline-accent md:min-h-8"
			>
				{CARD_SORT_KEYS.map((k) => (
					<option key={k} value={k}>
						{sortLabels[k]}
					</option>
				))}
			</select>
			<button
				type="button"
				onClick={() => setCardSort({ ...sort, dir: ascending ? -1 : 1 })}
				aria-label={ascending ? "Sorted ascending" : "Sorted descending"}
				title={ascending ? "Ascending" : "Descending"}
				className="flex min-h-10 min-w-10 items-center justify-center rounded-[10px] text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent md:min-h-8 md:min-w-8"
			>
				{ascending ? (
					<ArrowUp className="size-3.5" />
				) : (
					<ArrowDown className="size-3.5" />
				)}
			</button>
		</div>
	);
}

export function ViewModeSlot({ children }: { children?: ReactNode }) {
	const [target, setTarget] = useState<Element | null>(null);
	// Re-find the target when the DOM changes: a view can swap its title row
	// after data loads (Project shows ViewTitle, then ProjectHeader), which
	// would otherwise leave the toggle portaled into a detached node.
	useLayoutEffect(() => {
		const find = () => setTarget(document.querySelector("[data-view-actions]"));
		find();
		const observer = new MutationObserver(find);
		observer.observe(document.body, { childList: true, subtree: true });
		return () => observer.disconnect();
	}, []);
	const controls = (
		<>
			{children}
			<ViewModeToggle />
		</>
	);
	if (target) return createPortal(controls, target);
	return <div className="flex justify-end gap-2 pb-2">{controls}</div>;
}
