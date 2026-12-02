import { format, parseISO } from "date-fns";
import { Bell, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";

import { useReminderMutations, useTaskReminders } from "../lib/queries";
import { DateField } from "./DateField";

const TIME_SLOTS: Array<{ value: string; label: string }> = Array.from(
	{ length: 15 },
	(_, i) => {
		const hour = 7 + i;
		const h = String(hour).padStart(2, "0");
		const period = hour < 12 ? "AM" : "PM";
		const display = hour % 12 === 0 ? 12 : hour % 12;
		return { value: `${h}:00`, label: `${display}:00 ${period}` };
	},
);

export function TaskReminderField({ taskId }: { taskId: number }) {
	const { data: reminders = [] } = useTaskReminders(taskId);
	const { createReminder, deleteReminder } = useReminderMutations();
	const existing = reminders[0];

	const [date, setDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
	const [time, setTime] = useState("09:00");
	useEffect(() => {
		if (!existing) return;
		const at = parseISO(existing.remindAt);
		setDate(format(at, "yyyy-MM-dd"));
		setTime(format(at, "HH:mm"));
	}, [existing]);

	const save = (nextDate: string, nextTime: string) => {
		const dt = new Date(`${nextDate}T${nextTime}:00`);
		if (!nextDate || Number.isNaN(dt.getTime())) {
			toast.error("Invalid reminder date");
			return;
		}
		createReminder.mutate(
			{ taskId, remindAt: dt.toISOString() },
			{
				onSuccess: () => toast.success("Reminder set"),
				onError: (err) => toast.error(err.message),
			},
		);
	};
	const changeDate = (next: string) => {
		setDate(next);
		save(next, time);
	};
	const changeTime = (next: string) => {
		if (!next) return;
		setTime(next);
		save(date, next);
	};

	const remove = () => {
		if (!existing) return;
		deleteReminder.mutate(existing, {
			onSuccess: () => toast.success("Reminder deleted"),
			onError: (err) => toast.error(err.message),
		});
	};

	return (
		<div className="flex flex-col gap-1 text-xs text-muted">
			<span className="flex items-center gap-1">
				<Bell className="h-3.5 w-3.5" />
				Reminder
				{existing ? (
					<span className="text-accent">
						· {format(parseISO(existing.remindAt), "MMM d, h:mm a")}
					</span>
				) : null}
			</span>
			<DateField
				value={date}
				onChange={changeDate}
				dateOnly
				allowNone={false}
				aria-label="Reminder date"
			/>
			<div className="flex items-center gap-2">
				<Select value={time} onValueChange={changeTime}>
					<SelectTrigger className="h-9 w-auto" aria-label="Reminder time">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{TIME_SLOTS.map((slot) => (
							<SelectItem key={slot.value} value={slot.value}>
								{slot.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
				{existing ? (
					<button
						type="button"
						onClick={remove}
						aria-label="Delete reminder"
						className="rounded-md border border-border px-2 py-1.5 text-muted hover:text-p1"
					>
						<Trash2 className="h-3.5 w-3.5" />
					</button>
				) : null}
			</div>
		</div>
	);
}
