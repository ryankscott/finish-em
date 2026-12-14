import {
	useCallback,
	useEffect,
	useId,
	useMemo,
	useRef,
	useState,
} from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { getTaskCreateAutocomplete } from "@/lib/parsing/input-autocomplete";
import { parseTaskCreateInput } from "@/lib/parsing/parse-task-create-input";
import { cn } from "../lib/cn";
import { formatDateField } from "../lib/date-field";
import { useHotkeyScope } from "../lib/hotkeys";
import { parsedChips } from "../lib/parsed-chips";
import { useProjects, useTaskMutations } from "../lib/queries";
import {
	newTaskDraft,
	resolveTaskDraft,
	type TaskDraft,
} from "../lib/task-draft";
import { useIsMobile } from "../lib/use-is-mobile";
import { useKeyboardInset } from "../lib/use-viewport-inset";
import { useUi } from "../state/ui";
import { TaskFields } from "./TaskFields";

export function QuickAdd() {
	const ui = useUi();
	const formId = useId();
	const isMobile = useIsMobile();
	const keyboardInset = useKeyboardInset();
	const { data: projects = [] } = useProjects();
	const { createTask } = useTaskMutations();
	const [draft, setDraft] = useState<TaskDraft>(() => newTaskDraft(0));
	const [error, setError] = useState("");
	const titleRef = useRef<HTMLTextAreaElement>(null);
	const scrollRef = useRef<HTMLDivElement>(null);
	// Focus during mount, inside the opening tap. A delayed effect can lose iOS
	// keyboard activation; preventScroll keeps the form at its initial position.
	const mountTitle = useCallback((node: HTMLTextAreaElement | null) => {
		titleRef.current = node;
		node?.focus({ preventScroll: true });
	}, []);
	const options = ui.quickAdd;
	const open = options !== null;
	const inboxId = projects.find((p) => p.isInbox)?.id ?? 0;

	useEffect(() => {
		if (!options) return;
		setDraft(
			newTaskDraft(
				options.parentTask?.projectId ?? options.projectId ?? inboxId,
				window.location.pathname === "/today" ||
					window.location.pathname === "/",
			),
		);
		setError("");
	}, [options, inboxId]);

	const parsed = useMemo(
		() =>
			draft.title.trim() ? parseTaskCreateInput(draft.title, projects) : null,
		[draft.title, projects],
	);
	const chips = useMemo(
		() => parsedChips(parsed, projects),
		[parsed, projects],
	);
	// Typed tokens win on submit (resolveTaskDraft), so the fields echo them.
	const shown: TaskDraft = parsed?.usedTokens
		? {
				...draft,
				priority: parsed.input.priority ?? draft.priority,
				projectId: parsed.input.projectId ?? draft.projectId,
				scheduled: parsed.input.scheduledAt
					? formatDateField(parsed.input.scheduledAt)
					: draft.scheduled,
				due: parsed.input.dueAt
					? formatDateField(parsed.input.dueAt)
					: draft.due,
			}
		: draft;
	const preview =
		chips.length > 0 ? (
			<ul
				aria-live="polite"
				aria-label="Understood from your text"
				className="mt-1 mb-2 flex flex-wrap gap-1.5"
			>
				{chips.map((chip) => (
					<li
						key={chip.key}
						className={cn(
							"rounded-md bg-accent-soft px-2 py-0.5 text-xs text-accent",
							chip.tone === "p1" &&
								"bg-transparent text-p1 ring-1 ring-inset ring-p1/40",
						)}
					>
						{chip.label}
					</li>
				))}
			</ul>
		) : null;

	const submit = () => {
		if (createTask.isPending) return;
		const result = resolveTaskDraft(
			draft,
			projects,
			undefined,
			options?.parentTask,
		);
		if (result.error) {
			setError(result.error);
			return;
		}
		if (!result.input) return;
		createTask.mutate(result.input, {
			onSuccess: (task) => {
				toast.success(`Added “${task.title}”`);
				ui.closeQuickAdd();
			},
			onError: (err) => setError(err.message),
		});
	};
	useHotkeyScope(
		{ escape: () => ui.closeQuickAdd(), "mod+enter": () => submit() },
		{ enabled: open, allowInInput: true },
	);

	const fields = (
		<form
			id={formId}
			onSubmit={(e) => {
				e.preventDefault();
				submit();
			}}
			className="flex min-w-0 flex-col"
			onKeyDown={(e) => {
				if (e.target === titleRef.current && e.key === "Tab") {
					const suggestion = getTaskCreateAutocomplete(draft.title, projects);
					if (suggestion) {
						e.preventDefault();
						setDraft({ ...draft, title: suggestion.nextValue });
						return;
					}
				}
				if (
					e.target === titleRef.current &&
					e.key === "Enter" &&
					!e.shiftKey &&
					!e.metaKey &&
					!e.ctrlKey &&
					!e.nativeEvent.isComposing
				) {
					e.preventDefault();
					submit();
				}
			}}
		>
			{options?.parentTask && (
				<p className="mb-4 truncate text-xs text-muted">
					Subtask of {options.parentTask.title}
				</p>
			)}
			<TaskFields
				value={shown}
				onChange={(next) =>
					// A title edit must not copy echoed token values into the draft.
					setDraft(
						next.title !== shown.title ? { ...draft, title: next.title } : next,
					)
				}
				projects={projects}
				titleRef={mountTitle}
				preview={preview}
				compact
			/>
			{error && (
				<p role="alert" className="mt-3 text-sm text-p1">
					{error}
				</p>
			)}
		</form>
	);
	const footer = (
		<div className="flex items-center justify-between gap-3 pt-5">
			<span className="text-xs text-muted">
				{isMobile ? null : (
					<>
						<kbd className="font-sans">Enter</kbd> to add
					</>
				)}
			</span>
			<Button type="submit" form={formId} disabled={createTask.isPending}>
				{createTask.isPending ? "Adding…" : "Add task"}
			</Button>
		</div>
	);
	if (isMobile)
		return (
			<Sheet open={open} onOpenChange={(next) => !next && ui.closeQuickAdd()}>
				<SheetContent
					side="bottom"
					showClose={false}
					aria-describedby={undefined}
					onOpenAutoFocus={(e) => {
						e.preventDefault();
						titleRef.current?.focus({ preventScroll: true });
						if (scrollRef.current) scrollRef.current.scrollTop = 0;
					}}
					className="flex h-[100dvh] max-h-none flex-col rounded-none bg-surface-raised p-0 data-[state=open]:animate-none data-[state=closed]:animate-none"
					style={
						keyboardInset > 0
							? {
									bottom: keyboardInset,
									height: `calc(100dvh - ${keyboardInset}px)`,
								}
							: undefined
					}
				>
					<header className="flex shrink-0 items-center justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-4">
						<SheetTitle className="text-lg">New task</SheetTitle>
						<button
							type="button"
							className="min-h-11 md:min-h-9 px-2 text-xs text-muted"
							onClick={() => ui.closeQuickAdd()}
						>
							Cancel
						</button>
					</header>
					<div
						ref={scrollRef}
						className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-3"
					>
						{fields}
					</div>
					<div className="shrink-0 border-t border-border px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
						{footer}
					</div>
				</SheetContent>
			</Sheet>
		);
	return (
		<Dialog open={open} onOpenChange={(next) => !next && ui.closeQuickAdd()}>
			<DialogContent
				aria-describedby={undefined}
				onOpenAutoFocus={(e) => {
					e.preventDefault();
					titleRef.current?.focus({ preventScroll: true });
					if (scrollRef.current) scrollRef.current.scrollTop = 0;
				}}
				className="flex max-h-[90dvh] w-[calc(100%-3rem)] max-w-[500px] flex-col gap-0 overflow-y-auto rounded-2xl bg-surface-raised p-5"
			>
				<DialogTitle className="mb-4 text-heading font-medium">
					New task
				</DialogTitle>
				{fields}
				{footer}
			</DialogContent>
		</Dialog>
	);
}
