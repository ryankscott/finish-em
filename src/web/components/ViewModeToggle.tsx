import { LayoutList, Table2 } from "lucide-react";
import { useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";

import type { ViewMode } from "../lib/list-view";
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
export function ViewModeSlot() {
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
	if (target) return createPortal(<ViewModeToggle />, target);
	return (
		<div className="flex justify-end pb-2">
			<ViewModeToggle />
		</div>
	);
}
