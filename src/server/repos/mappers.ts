import type {
	AppSettings,
	CalendarEvent,
	CheckinKind,
	DayLog,
	Goal,
	GoalPeriod,
	Person,
	Priority,
	Project,
	Reminder,
	ReminderStatus,
	Task,
	TaskCheckin,
	TaskStatus,
} from "@/server/types";

export function mapProjectRow(row: Record<string, unknown>): Project {
	return {
		id: Number(row.id),
		name: String(row.name),
		emoji: row.emoji ? String(row.emoji) : null,
		description: String(row.description ?? ""),
		startAt: row.start_at ? String(row.start_at) : null,
		endAt: row.end_at ? String(row.end_at) : null,
		color: String(row.color),
		isInbox: Number(row.is_inbox) === 1,
		sortOrder: Number(row.sort_order ?? 0),
		resources: [],
		createdAt: String(row.created_at),
		updatedAt: String(row.updated_at),
	};
}

export function mapTaskRow(row: Record<string, unknown>): Task {
	return {
		id: Number(row.id),
		projectId: Number(row.project_id),
		parentTaskId:
			row.parent_task_id === null || row.parent_task_id === undefined
				? null
				: Number(row.parent_task_id),
		title: String(row.title),
		notes: String(row.notes),
		priority: Number(row.priority) as Priority,
		scheduledAt: row.scheduled_at ? String(row.scheduled_at) : null,
		dueAt: row.due_at ? String(row.due_at) : null,
		dueTimezone: row.due_timezone ? String(row.due_timezone) : null,
		recurrencePreset:
			(row.recurrence_preset as Task["recurrencePreset"]) ?? null,
		recurrenceRRule: row.recurrence_rrule ? String(row.recurrence_rrule) : null,
		status: String(row.status) as TaskStatus,
		someday: Number(row.someday) === 1,
		planOrder: Number(row.plan_order ?? 0),
		startedAt: row.started_at ? String(row.started_at) : null,
		// Explicit null check, not truthiness: 0 is a legal estimate.
		estimateMinutes:
			row.estimate_minutes === null || row.estimate_minutes === undefined
				? null
				: Number(row.estimate_minutes),
		plannedStartAt: row.planned_start_at ? String(row.planned_start_at) : null,
		completedAt: row.completed_at ? String(row.completed_at) : null,
		deletedAt: row.deleted_at ? String(row.deleted_at) : null,
		calendarEventUid: row.calendar_event_uid
			? String(row.calendar_event_uid)
			: null,
		delegateStatus: row.delegate_status
			? (String(row.delegate_status) as Task["delegateStatus"])
			: null,
		delegateAgent: row.delegate_agent
			? (String(row.delegate_agent) as Task["delegateAgent"])
			: null,
		delegatePersonId:
			row.delegate_person_id === null || row.delegate_person_id === undefined
				? null
				: Number(row.delegate_person_id),
		delegatedAt: row.delegated_at ? String(row.delegated_at) : null,
		followUpAt: row.follow_up_at ? String(row.follow_up_at) : null,
		createdAt: String(row.created_at),
		updatedAt: String(row.updated_at),
	};
}

export function mapPersonRow(row: Record<string, unknown>): Person {
	return {
		id: Number(row.id),
		name: String(row.name),
		handle: row.handle ? String(row.handle) : null,
		createdAt: String(row.created_at),
		updatedAt: String(row.updated_at),
	};
}

export function mapCheckinRow(row: Record<string, unknown>): TaskCheckin {
	return {
		id: Number(row.id),
		taskId: Number(row.task_id),
		kind: String(row.kind) as CheckinKind,
		note: String(row.note ?? ""),
		createdAt: String(row.created_at),
	};
}

export function mapCalendarEventRow(
	row: Record<string, unknown>,
): CalendarEvent {
	return {
		id: Number(row.id),
		uid: String(row.uid),
		recurrenceId: String(row.recurrence_id ?? ""),
		summary: String(row.summary ?? ""),
		startAt: String(row.start_at),
		endAt: row.end_at ? String(row.end_at) : null,
		allDay: Number(row.all_day) === 1,
		location: row.location ? String(row.location) : null,
		organizer: row.organizer ? String(row.organizer) : null,
	};
}

export function mapReminderRow(row: Record<string, unknown>): Reminder {
	return {
		id: Number(row.id),
		taskId: Number(row.task_id),
		remindAt: String(row.remind_at),
		status: String(row.status) as ReminderStatus,
		snoozedUntil: row.snoozed_until ? String(row.snoozed_until) : null,
		firedAt: row.fired_at ? String(row.fired_at) : null,
		createdAt: String(row.created_at),
		updatedAt: String(row.updated_at),
	};
}

export function mapGoalRow(row: Record<string, unknown>): Goal {
	return {
		id: Number(row.id),
		periodType: String(row.period_type) as GoalPeriod,
		periodStart: String(row.period_start),
		title: String(row.title),
		done: Number(row.done) === 1,
		createdAt: String(row.created_at),
		updatedAt: String(row.updated_at),
	};
}

export function mapSettingsRow(row: Record<string, unknown>): AppSettings {
	return {
		id: 1,
		timezone: String(row.timezone),
		calendarIcsUrl: row.calendar_ics_url ? String(row.calendar_ics_url) : null,
		calendarLastSyncedAt: row.calendar_last_synced_at
			? String(row.calendar_last_synced_at)
			: null,
		createdAt: String(row.created_at),
		updatedAt: String(row.updated_at),
	};
}

export function mapDayLogRow(row: Record<string, unknown>): DayLog {
	return {
		day: String(row.day),
		plannedAt: row.planned_at ? String(row.planned_at) : null,
		closedAt: row.closed_at ? String(row.closed_at) : null,
	};
}
