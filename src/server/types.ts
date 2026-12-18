export type Priority = 1 | 2 | 3 | 4;
export type TaskStatus = "open" | "completed";
export type GoalPeriod = "daily" | "weekly";
export type ReminderStatus = "pending" | "fired" | "snoozed" | "dismissed";

export type RecurrencePreset =
	| "daily"
	| "weekly"
	| "monthly"
	| "yearly"
	| "every_weekday"
	| null;

export type ProjectResource = {
	id: number;
	label: string;
	url: string;
	sortOrder: number;
};

export type ProjectResourceInput = {
	label: string;
	url: string;
};

export type Project = {
	id: number;
	name: string;
	emoji: string | null;
	description: string;
	startAt: string | null;
	endAt: string | null;
	color: string;
	isInbox: boolean;
	sortOrder: number;
	resources: ProjectResource[];
	createdAt: string;
	updatedAt: string;
};

export type Task = {
	id: number;
	projectId: number;
	parentTaskId: number | null;
	title: string;
	notes: string;
	priority: Priority;
	scheduledAt: string | null;
	dueAt: string | null;
	dueTimezone: string | null;
	recurrencePreset: RecurrencePreset;
	recurrenceRRule: string | null;
	status: TaskStatus;
	someday: boolean;
	planOrder: number;
	startedAt: string | null;
	estimateMinutes: number | null;
	plannedStartAt: string | null;
	completedAt: string | null;
	deletedAt: string | null;
	calendarEventUid: string | null;
	delegateStatus: DelegateStatus | null;
	delegateAgent: DelegateAgent | null;
	delegatePersonId: number | null;
	delegatedAt: string | null;
	followUpAt: string | null;
	createdAt: string;
	updatedAt: string;
};

export type DelegateStatus = "delegated" | "review";

export type ListColumnType = "text" | "number" | "select" | "check";

export type ListColumn = {
	id: number;
	name: string;
	type: ListColumnType;
	/** Option labels for a `select` column. */
	options: string[];
	position: number;
	createdAt: string;
	updatedAt: string;
};

export type TaskFieldValue = {
	taskId: number;
	columnId: number;
	value: string;
};

export type Person = {
	id: number;
	name: string;
	/** Slack handle or email, used to draft a nudge. */
	handle: string | null;
	createdAt: string;
	updatedAt: string;
};

export type CheckinKind = "handoff" | "nudge" | "update" | "review";

export type TaskCheckin = {
	id: number;
	taskId: number;
	kind: CheckinKind;
	note: string;
	createdAt: string;
};
export type DelegateAgent = "claude" | "claude-code" | "chatgpt" | "codex";

export type CalendarEvent = {
	id: number;
	uid: string;
	recurrenceId: string;
	summary: string;
	startAt: string;
	endAt: string | null;
	allDay: boolean;
	location: string | null;
	organizer: string | null;
};

export type Reminder = {
	id: number;
	taskId: number;
	remindAt: string;
	status: ReminderStatus;
	snoozedUntil: string | null;
	/** When the reminder was first delivered; null until then. */
	firedAt: string | null;
	createdAt: string;
	updatedAt: string;
};

export type Goal = {
	id: number;
	periodType: GoalPeriod;
	periodStart: string;
	title: string;
	done: boolean;
	createdAt: string;
	updatedAt: string;
};

export type CompletionLog = {
	id: number;
	taskId: number;
	title: string;
	completedAt: string;
	notes: string;
	createdAt: string;
};

export type AppSettings = {
	id: 1;
	timezone: string;
	calendarIcsUrl: string | null;
	calendarLastSyncedAt: string | null;
	createdAt: string;
	updatedAt: string;
};

export type TaskFilters = {
	projectId?: number;
	status?: TaskStatus;
	from?: string;
	to?: string;
	noDueDate?: boolean;
	priority?: Priority;
	parentTaskId?: number | null;
	rootsOnly?: boolean;
	someday?: boolean;
	recurring?: boolean;
	staleBefore?: string;
	/** Commitment window on `scheduled_at`, as opposed to `from`/`to` on `due_at`. */
	scheduledFrom?: string;
	scheduledTo?: string;
	/** Only tasks with no `scheduled_at` -- the backlog. */
	unplanned?: boolean;
	/** Delegated tasks: one state, or `any` for both. */
	delegateStatus?: DelegateStatus | "any";
	delegatePersonId?: number;
	/** Delegated tasks whose follow-up date is on or before this. */
	followUpBy?: string;
};

export type DayLog = {
	day: string;
	plannedAt: string | null;
	closedAt: string | null;
};
