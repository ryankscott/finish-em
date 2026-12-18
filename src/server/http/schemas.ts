import { z } from "@hono/zod-openapi";

export const prioritySchema = z
	.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)])
	.openapi({ description: "Task priority: 1=Urgent, 2=High, 3=Normal, 4=Low" });

export const taskStatusSchema = z.enum(["open", "completed"]);
export const delegateStatusSchema = z.enum(["delegated", "review"]);
export const delegateAgentSchema = z.enum([
	"claude",
	"claude-code",
	"chatgpt",
	"codex",
]);

export const recurrencePresetSchema = z.enum([
	"daily",
	"weekly",
	"monthly",
	"yearly",
	"every_weekday",
]);

export const reminderStatusSchema = z.enum([
	"pending",
	"fired",
	"snoozed",
	"dismissed",
]);

export const goalPeriodSchema = z.enum(["daily", "weekly"]);

export const settingsSchema = z
	.object({
		id: z.literal(1),
		timezone: z.string(),
		calendarIcsUrl: z.string().nullable(),
		calendarLastSyncedAt: z.string().nullable(),
		createdAt: z.string(),
		updatedAt: z.string(),
	})
	.openapi("Settings");

export const settingsUpdateSchema = z
	.object({
		timezone: z.string().optional(),
		calendarIcsUrl: z.string().nullable().optional(),
	})
	.openapi("SettingsUpdate");

export const calendarEventSchema = z
	.object({
		id: z.number().int(),
		uid: z.string(),
		recurrenceId: z.string(),
		summary: z.string(),
		startAt: z.string(),
		endAt: z.string().nullable(),
		allDay: z.boolean(),
		location: z.string().nullable(),
		organizer: z.string().nullable(),
	})
	.openapi("CalendarEvent");

export const calendarQuerySchema = z
	.object({
		from: z.string().optional(),
		to: z.string().optional(),
	})
	.openapi("CalendarQuery");

export const calendarRefreshResultSchema = z
	.object({
		count: z.number().int(),
		lastSyncedAt: z.string(),
	})
	.openapi("CalendarRefreshResult");

export const linkEventSchema = z
	.object({
		eventUid: z.string().nullable(),
	})
	.openapi("LinkEvent");

export const projectResourceSchema = z
	.object({
		id: z.number().int(),
		label: z.string(),
		url: z.string(),
		sortOrder: z.number().int(),
	})
	.openapi("ProjectResource");

const projectResourceInputSchema = z.object({
	label: z.string(),
	url: z.string(),
});

export const projectSchema = z
	.object({
		id: z.number().int(),
		name: z.string(),
		emoji: z.string().nullable(),
		description: z.string(),
		startAt: z.string().nullable(),
		endAt: z.string().nullable(),
		color: z.string(),
		isInbox: z.boolean(),
		sortOrder: z.number().int(),
		resources: projectResourceSchema.array(),
		createdAt: z.string(),
		updatedAt: z.string(),
	})
	.openapi("Project");

const projectInputFields = {
	name: z.string().min(1),
	emoji: z.string().nullable().optional(),
	description: z.string().optional(),
	startAt: z.string().nullable().optional(),
	endAt: z.string().nullable().optional(),
	color: z.string().optional(),
	isInbox: z.boolean().optional(),
	resources: projectResourceInputSchema.array().optional(),
};

export const projectCreateSchema = z
	.object(projectInputFields)
	.openapi("ProjectCreate");

export const projectUpdateSchema = z
	.object({ ...projectInputFields, name: z.string().min(1).optional() })
	.openapi("ProjectUpdate");

export const projectReorderSchema = z
	.object({ projectIds: z.number().int().array() })
	.openapi("ProjectReorder");

// Capped at a day: a fat-fingered "600" must not render a block taller than
// the whole grid.
const estimateMinutesSchema = z.number().int().min(0).max(1440);

export const taskSchema = z
	.object({
		id: z.number().int(),
		projectId: z.number().int(),
		parentTaskId: z.number().int().nullable(),
		title: z.string(),
		notes: z.string(),
		priority: prioritySchema,
		scheduledAt: z.string().nullable(),
		dueAt: z.string().nullable(),
		dueTimezone: z.string().nullable(),
		recurrencePreset: recurrencePresetSchema.nullable(),
		recurrenceRRule: z.string().nullable(),
		status: taskStatusSchema,
		someday: z.boolean(),
		planOrder: z.number().int(),
		startedAt: z.string().nullable(),
		estimateMinutes: z.number().int().nullable(),
		plannedStartAt: z.string().nullable(),
		completedAt: z.string().nullable(),
		deletedAt: z.string().nullable(),
		calendarEventUid: z.string().nullable(),
		delegateStatus: delegateStatusSchema.nullable(),
		delegateAgent: delegateAgentSchema.nullable(),
		delegatePersonId: z.number().int().nullable(),
		delegatedAt: z.string().nullable(),
		followUpAt: z.string().nullable(),
		createdAt: z.string(),
		updatedAt: z.string(),
	})
	.openapi("Task");

export const taskCreateSchema = z
	.object({
		projectId: z.number().int(),
		parentTaskId: z.number().int().nullable().optional(),
		title: z.string().min(1),
		notes: z.string().optional(),
		priority: prioritySchema.optional(),
		scheduledAt: z.string().nullable().optional(),
		dueAt: z.string().nullable().optional(),
		dueTimezone: z.string().nullable().optional(),
		recurrencePreset: recurrencePresetSchema.nullable().optional(),
		recurrenceRRule: z.string().nullable().optional(),
		someday: z.boolean().optional(),
		estimateMinutes: estimateMinutesSchema.nullable().optional(),
	})
	.openapi("TaskCreate");

export const taskUpdateSchema = z
	.object({
		title: z.string().min(1).optional(),
		notes: z.string().optional(),
		projectId: z.number().int().optional(),
		parentTaskId: z.number().int().nullable().optional(),
		priority: prioritySchema.optional(),
		scheduledAt: z.string().nullable().optional(),
		dueAt: z.string().nullable().optional(),
		dueTimezone: z.string().optional(),
		recurrencePreset: recurrencePresetSchema.nullable().optional(),
		recurrenceRRule: z.string().nullable().optional(),
		someday: z.boolean().optional(),
		estimateMinutes: estimateMinutesSchema.nullable().optional(),
		plannedStartAt: z.string().nullable().optional(),
		delegateStatus: delegateStatusSchema.nullable().optional(),
		delegateAgent: delegateAgentSchema.nullable().optional(),
		delegatePersonId: z.number().int().nullable().optional(),
		followUpAt: z.string().nullable().optional(),
	})
	.openapi("TaskUpdate");

export const listColumnTypeSchema = z.enum([
	"text",
	"number",
	"select",
	"check",
]);

export const listColumnSchema = z
	.object({
		id: z.number().int(),
		name: z.string(),
		type: listColumnTypeSchema,
		options: z.array(z.string()),
		position: z.number().int(),
		createdAt: z.string(),
		updatedAt: z.string(),
	})
	.openapi("ListColumn");

export const listColumnCreateSchema = z
	.object({
		name: z.string().trim().min(1),
		type: listColumnTypeSchema,
		options: z.array(z.string()).optional(),
	})
	.openapi("ListColumnCreate");

export const listColumnUpdateSchema = z
	.object({
		name: z.string().trim().min(1).optional(),
		options: z.array(z.string()).optional(),
	})
	.openapi("ListColumnUpdate");

export const taskFieldValueSchema = z
	.object({
		taskId: z.number().int(),
		columnId: z.number().int(),
		value: z.string(),
	})
	.openapi("TaskFieldValue");

export const taskFieldValueSetSchema = z
	.object({
		taskIds: z.array(z.number().int()).min(1).max(500),
		columnId: z.number().int(),
		value: z.string(),
	})
	.openapi("TaskFieldValueSet");

export const personSchema = z
	.object({
		id: z.number().int(),
		name: z.string(),
		handle: z.string().nullable(),
		createdAt: z.string(),
		updatedAt: z.string(),
	})
	.openapi("Person");

export const personCreateSchema = z
	.object({
		name: z.string().trim().min(1),
		handle: z.string().nullable().optional(),
	})
	.openapi("PersonCreate");

export const personUpdateSchema = z
	.object({
		name: z.string().trim().min(1).optional(),
		handle: z.string().nullable().optional(),
	})
	.openapi("PersonUpdate");

export const checkinKindSchema = z.enum([
	"handoff",
	"nudge",
	"update",
	"review",
]);

export const checkinSchema = z
	.object({
		id: z.number().int(),
		taskId: z.number().int(),
		kind: checkinKindSchema,
		note: z.string(),
		createdAt: z.string(),
	})
	.openapi("TaskCheckin");

export const checkinCreateSchema = z
	.object({
		kind: checkinKindSchema,
		note: z.string().optional(),
	})
	.openapi("TaskCheckinCreate");

const queryBoolean = z
	.enum(["true", "false"])
	.transform((value) => value === "true");

export const taskQuerySchema = z
	.object({
		projectId: z.coerce.number().int().optional(),
		status: taskStatusSchema.optional(),
		from: z.string().optional(),
		to: z.string().optional(),
		priority: z.coerce.number().pipe(prioritySchema).optional(),
		noDueDate: queryBoolean.optional(),
		parentTaskId: z
			.string()
			.transform((value) => (value === "null" ? null : Number(value)))
			.optional(),
		rootsOnly: queryBoolean.optional(),
		someday: queryBoolean.optional(),
		recurring: queryBoolean.optional(),
		scheduledFrom: z.string().optional(),
		scheduledTo: z.string().optional(),
		unplanned: queryBoolean.optional(),
		delegateStatus: z.enum(["delegated", "review", "any"]).optional(),
		delegatePersonId: z.coerce.number().int().optional(),
		followUpBy: z.string().optional(),
	})
	.openapi("TaskQuery");

export const delegateResultSchema = z
	.object({
		result: z.string().min(1),
		agent: delegateAgentSchema.optional(),
	})
	.openapi("DelegateResult");

export const planDaySchema = z
	.object({
		day: z.string(),
		taskIds: z.number().int().array(),
	})
	.openapi("PlanDay");

/** A local calendar day, `yyyy-mm-dd`. */
export const dayParamSchema = z
	.object({ day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) })
	.openapi("DayParam");

export const dayLogSchema = z
	.object({
		day: z.string(),
		plannedAt: z.string().nullable(),
		closedAt: z.string().nullable(),
	})
	.openapi("DayLog");

export const goalSchema = z
	.object({
		id: z.number().int(),
		periodType: goalPeriodSchema,
		periodStart: z.string(),
		title: z.string(),
		done: z.boolean(),
		createdAt: z.string(),
		updatedAt: z.string(),
	})
	.openapi("Goal");

export const goalQuerySchema = z.object({
	periodType: goalPeriodSchema.optional(),
	periodStart: z.string().optional(),
});

export const goalCreateSchema = z
	.object({
		periodType: goalPeriodSchema,
		periodStart: z.string(),
		title: z.string().min(1),
		done: z.boolean().optional(),
	})
	.openapi("GoalCreate");

export const goalUpdateSchema = z
	.object({
		title: z.string().min(1).optional(),
		done: z.boolean().optional(),
	})
	.openapi("GoalUpdate");

export const reminderSchema = z
	.object({
		id: z.number().int(),
		taskId: z.number().int(),
		remindAt: z.string(),
		status: reminderStatusSchema,
		snoozedUntil: z.string().nullable(),
		firedAt: z.string().nullable(),
		createdAt: z.string(),
		updatedAt: z.string(),
	})
	.openapi("Reminder");

export const reminderFireSchema = z
	.object({ ids: z.array(z.number().int()).max(200) })
	.openapi("ReminderFire");

export const reminderFireResultSchema = z
	.object({ fired: z.number().int() })
	.openapi("ReminderFireResult");

export const reminderSnoozeSchema = z
	.object({
		preset: z.enum([
			"this_morning",
			"this_evening",
			"tomorrow_morning",
			"next_week",
			"custom",
		]),
		customMinutes: z.number().int().positive().optional(),
	})
	.openapi("ReminderSnooze");

export const reminderWithTitleSchema = reminderSchema
	.extend({ taskTitle: z.string() })
	.openapi("ReminderWithTitle");

export const reminderCreateSchema = z
	.object({
		remindAt: z.string(),
		status: reminderStatusSchema.optional(),
	})
	.openapi("ReminderCreate");

export const completionLogSchema = z
	.object({
		id: z.number().int(),
		taskId: z.number().int(),
		title: z.string(),
		completedAt: z.string(),
		notes: z.string(),
		createdAt: z.string(),
	})
	.openapi("CompletionLog");

export const idParamSchema = z.object({
	id: z.coerce
		.number()
		.int()
		.openapi({ param: { name: "id", in: "path" } }),
});

export const errorSchema = z.object({ error: z.string() }).openapi("Error");

export const emptySchema = z.object({}).openapi("Empty");

export const healthSchema = z.object({ ok: z.literal(true) }).openapi("Health");

export const changesSchema = z
	.object({ version: z.number().int() })
	.openapi("Changes");

export const loginSchema = z
	.object({ password: z.string().min(1) })
	.openapi("Login");

export const sessionSchema = z
	.object({ authenticated: z.boolean() })
	.openapi("Session");

export const pushConfigSchema = z
	.object({ publicKey: z.string().nullable() })
	.openapi("PushConfig");

export const pushSubscribeSchema = z
	.object({
		endpoint: z.string().url(),
		keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }),
	})
	.openapi("PushSubscribe");

export const pushUnsubscribeSchema = z
	.object({ endpoint: z.string().url() })
	.openapi("PushUnsubscribe");

export const pushTestResultSchema = z
	.object({ sent: z.number().int(), removed: z.number().int() })
	.openapi("PushTestResult");
