import { format, parseISO } from "date-fns";
import { Check, MessageCircle, Undo2, UserRound } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { CheckinKind, Task } from "@/server/types";
import {
	appendDoneWhen,
	daysSince,
	defaultFollowUp,
	findPerson,
	isFollowUpDue,
	nudgeMessage,
} from "../lib/people-delegation";
import {
	useCheckins,
	usePeople,
	usePeopleMutations,
	useTaskMutations,
} from "../lib/queries";
import { useUi } from "../state/ui";
import { DateField } from "./DateField";

const sectionClass =
	"flex flex-col gap-3 rounded-xl border border-border bg-surface p-3";

const KIND_LABEL: Record<CheckinKind, string> = {
	handoff: "Handed off",
	nudge: "Nudged",
	update: "Update",
	review: "Ready for review",
};

const shortDate = (iso: string) => format(parseISO(iso), "MMM d");

type Update = Parameters<
	ReturnType<typeof useTaskMutations>["updateTask"]["mutate"]
>[0]["input"];

function useSetDelegation(task: Task) {
	const { updateTask } = useTaskMutations();
	return {
		pending: updateTask.isPending,
		set: (input: Update, message: string, after?: () => void) =>
			updateTask.mutate(
				{ taskId: task.id, before: task, input },
				{
					onSuccess: () => {
						toast.success(message);
						after?.();
					},
					onError: (err) => toast.error(err.message),
				},
			),
	};
}

/** The form that hands a task to a person. */
export function PersonDelegateForm({
	task,
	onClose,
}: {
	task: Task;
	onClose: () => void;
}) {
	const nameId = useId();
	const listId = useId();
	const dateId = useId();
	const doneId = useId();
	const { data: people = [] } = usePeople();
	const { createPerson } = usePeopleMutations();
	const { set, pending } = useSetDelegation(task);
	const [name, setName] = useState("");
	const [followUp, setFollowUp] = useState(() => defaultFollowUp(new Date()));
	const [doneWhen, setDoneWhen] = useState("");
	const [error, setError] = useState("");

	const submit = async () => {
		if (!name.trim()) {
			setError("Enter a name.");
			return;
		}
		try {
			const person =
				findPerson(people, name) ??
				(await createPerson.mutateAsync({ name: name.trim() }));
			set(
				{
					delegatePersonId: person.id,
					delegateStatus: "delegated",
					followUpAt: followUp || null,
					notes: appendDoneWhen(task.notes, doneWhen),
				},
				`Delegated to ${person.name}`,
				onClose,
			);
		} catch (err) {
			toast.error((err as Error).message);
		}
	};

	return (
		<section className={sectionClass} aria-label="Delegate to a person">
			<label htmlFor={nameId} className="text-xs text-muted">
				Person
			</label>
			<Input
				id={nameId}
				list={listId}
				value={name}
				autoFocus
				placeholder="Type a name"
				aria-invalid={Boolean(error)}
				onChange={(e) => {
					setName(e.target.value);
					setError("");
				}}
				onKeyDown={(e) => {
					if (e.key === "Enter") submit();
				}}
			/>
			<datalist id={listId}>
				{people.map((p) => (
					<option key={p.id} value={p.name} />
				))}
			</datalist>
			{error && <p className="text-xs text-destructive">{error}</p>}
			<label htmlFor={dateId} className="text-xs text-muted">
				Follow up on
			</label>
			<DateField
				id={dateId}
				dateOnly
				allowNone
				value={followUp}
				onChange={setFollowUp}
			/>
			<label htmlFor={doneId} className="text-xs text-muted">
				What done looks like (optional)
			</label>
			<Textarea
				id={doneId}
				rows={2}
				value={doneWhen}
				onChange={(e) => setDoneWhen(e.target.value)}
				className="text-xs"
			/>
			<div className="flex justify-end gap-2">
				<Button type="button" variant="ghost" size="sm" onClick={onClose}>
					Cancel
				</Button>
				<Button
					type="button"
					size="sm"
					disabled={pending || createPerson.isPending}
					onClick={submit}
				>
					<UserRound className="size-4" />
					Delegate task
				</Button>
			</div>
		</section>
	);
}

/** A task that is with a person: who, how long, the check-in log and actions. */
export function PersonDelegation({ task }: { task: Task }) {
	const noteId = useId();
	const ui = useUi();
	const today = new Date();
	const { data: people = [] } = usePeople();
	const { data: checkins = [] } = useCheckins(task.id);
	const { addCheckin } = usePeopleMutations();
	const { completeTask } = useTaskMutations();
	const { set, pending } = useSetDelegation(task);
	const [note, setNote] = useState("");

	const person = people.find((p) => p.id === task.delegatePersonId);
	const name = person?.name ?? "Someone";
	const review = task.delegateStatus === "review";
	const since = daysSince(task.delegatedAt, today);
	const late = isFollowUpDue(task, today);

	const log = (kind: CheckinKind, text: string, message: string) =>
		addCheckin.mutate(
			{ taskId: task.id, input: { kind, note: text } },
			{
				onSuccess: () => {
					toast.success(message);
					setNote("");
				},
				onError: (err) => toast.error(err.message),
			},
		);

	const nudge = async () => {
		const text = nudgeMessage({ name }, task);
		let copied = false;
		try {
			await navigator.clipboard.writeText(text);
			copied = true;
		} catch {}
		log(
			"nudge",
			note.trim() || "Asked for an update",
			copied ? "Nudge copied. Paste it into Slack or email." : "Nudge logged",
		);
		set({ followUpAt: defaultFollowUp(today) }, "Next follow-up set");
	};

	return (
		<section className={sectionClass} aria-label="Delegation">
			<p className="flex flex-wrap items-center gap-2 text-xs">
				<UserRound className="size-4 text-accent" />
				<span>
					{review
						? `${name} says it is done. Check it, then confirm.`
						: `With ${name}`}
					{since !== null && ` · ${since === 0 ? "today" : `${since}d`}`}
				</span>
				{task.followUpAt && !review && (
					<span
						className={
							late
								? "rounded-full bg-destructive/10 px-1.5 font-medium text-destructive"
								: "text-muted"
						}
					>
						Follow up {shortDate(task.followUpAt)}
					</span>
				)}
			</p>

			{checkins.length > 0 && (
				<ol className="flex flex-col gap-2 border-l-2 border-border pl-3">
					{checkins
						.slice()
						.reverse()
						.map((c) => (
							<li key={c.id} className="text-xs">
								<span className="font-medium">{KIND_LABEL[c.kind]}</span>
								<span className="text-muted"> · {shortDate(c.createdAt)}</span>
								{c.note && <p className="mt-0.5">{c.note}</p>}
							</li>
						))}
				</ol>
			)}

			<label htmlFor={noteId} className="text-xs text-muted">
				{review ? "What is still missing, to send it back" : "Log an update"}
			</label>
			<Textarea
				id={noteId}
				rows={2}
				value={note}
				onChange={(e) => setNote(e.target.value)}
				className="text-xs"
			/>
			<div className="flex flex-wrap justify-end gap-2">
				<Button
					type="button"
					variant="ghost"
					size="sm"
					disabled={pending}
					onClick={() => set({ delegateStatus: null }, "Taken back")}
				>
					<Undo2 className="size-4" />
					Take back
				</Button>
				{review ? (
					<>
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={!note.trim() || pending}
							onClick={() => {
								log(
									"update",
									`Sent back: ${note.trim()}`,
									`Sent back to ${name}`,
								);
								set(
									{
										delegateStatus: "delegated",
										followUpAt: defaultFollowUp(today),
									},
									"Back with them",
								);
							}}
						>
							Send back
						</Button>
						<Button
							type="button"
							size="sm"
							disabled={completeTask.isPending}
							onClick={() =>
								completeTask.mutate(task, {
									onSuccess: () => {
										toast.success("Confirmed and completed");
										ui.closeTaskEditor();
									},
									onError: (err) => toast.error(err.message),
								})
							}
						>
							<Check className="size-4" />
							Confirm done
						</Button>
					</>
				) : (
					<>
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={!note.trim() || addCheckin.isPending}
							onClick={() => log("update", note, "Update logged")}
						>
							Log update
						</Button>
						<Button type="button" variant="outline" size="sm" onClick={nudge}>
							<MessageCircle className="size-4" />
							Nudge
						</Button>
						<Button
							type="button"
							size="sm"
							disabled={pending}
							onClick={() =>
								set({ delegateStatus: "review" }, "Ready for review")
							}
						>
							Mark ready for review
						</Button>
					</>
				)}
			</div>
		</section>
	);
}
