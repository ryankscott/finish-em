import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SnoozePreset } from "@/server/services/reminders";
import type { Goal, Project, Reminder, Task } from "@/server/types";
import type { TaskQuery } from "@/shared/api-client";
import { snapshotGoal, snapshotTaskFields } from "@/shared/undo";

import { api } from "./api";
import { recordUndo } from "./undo";

export const keys = {
	settings: ["settings"] as const,
	projects: ["projects"] as const,
	tasks: (query: TaskQuery = {}) => ["tasks", query] as const,
	deletedTasks: ["tasks", "deleted"] as const,
	goals: (
		query: { periodType?: "daily" | "weekly"; periodStart?: string } = {},
	) => ["goals", query] as const,
	reminders: ["reminders"] as const,
	dueReminders: ["reminders", "due"] as const,
	taskReminders: (taskId: number) => ["reminders", "task", taskId] as const,
	calendar: (query: { from?: string; to?: string } = {}) =>
		["calendar", query] as const,
	completions: (query: { from?: string; to?: string } = {}) =>
		["completions", query] as const,
	// Nested under "tasks" so the blanket invalidate in useInvalidateTasks picks
	// it up without any extra wiring.
	dayLog: (day: string) => ["tasks", "day-log", day] as const,
	people: ["people"] as const,
	// Under "tasks" too: a task update that logs a handoff refreshes the log.
	checkins: (taskId: number) => ["tasks", "checkins", taskId] as const,
};

export function useSettings() {
	return useQuery({
		queryKey: keys.settings,
		queryFn: () => api.getSettings(),
	});
}

export function useProjects() {
	return useQuery({
		queryKey: keys.projects,
		queryFn: () => api.listProjects(),
	});
}

export function useTasks(query: TaskQuery = {}, enabled = true) {
	return useQuery({
		queryKey: keys.tasks(query),
		queryFn: () => api.listTasks(query),
		enabled,
	});
}

export function useDeletedTasks() {
	return useQuery({
		queryKey: keys.deletedTasks,
		queryFn: () => api.listDeletedTasks(),
	});
}

export function useGoals(query: {
	periodType?: "daily" | "weekly";
	periodStart?: string;
}) {
	return useQuery({
		queryKey: keys.goals(query),
		queryFn: () => api.listGoals(query),
	});
}

export function useCompletions(
	query: { from?: string; to?: string } = {},
	enabled = true,
) {
	return useQuery({
		queryKey: keys.completions(query),
		queryFn: () => api.listCompletions(query),
		enabled,
	});
}

export function useAllReminders() {
	return useQuery({
		queryKey: keys.reminders,
		queryFn: () => api.listAllReminders(),
	});
}

/**
 * Reminders whose time has passed: both not-yet-delivered and delivered but
 * not acted on ("missed"). Polled on its own timer because reminders become
 * due by the clock, not by a write that bumps the change version.
 */
export function useDueReminders() {
	return useQuery({
		queryKey: keys.dueReminders,
		queryFn: () => api.listDueReminders(),
		refetchInterval: 30_000,
		refetchIntervalInBackground: true,
		refetchOnWindowFocus: true,
	});
}

export function useTaskReminders(taskId: number | null) {
	return useQuery({
		queryKey: keys.taskReminders(taskId ?? 0),
		queryFn: () => api.listTaskReminders(taskId as number),
		enabled: taskId !== null,
	});
}

export function useCalendarEvents(
	query: { from?: string; to?: string } = {},
	enabled = true,
) {
	return useQuery({
		queryKey: keys.calendar(query),
		queryFn: () => api.listCalendarEvents(query),
		enabled,
	});
}

export function useCalendarMutations() {
	const queryClient = useQueryClient();
	const invalidate = () => {
		queryClient.invalidateQueries({ queryKey: ["calendar"] });
		queryClient.invalidateQueries({ queryKey: ["tasks"] });
	};

	const refreshCalendar = useMutation({
		mutationFn: () => api.refreshCalendar(),
		onSettled: invalidate,
	});

	const linkTaskToEvent = useMutation({
		mutationFn: ({
			taskId,
			eventUid,
		}: {
			taskId: number;
			eventUid: string | null;
		}) => api.linkTaskToEvent(taskId, eventUid),
		onSettled: invalidate,
	});

	return { refreshCalendar, linkTaskToEvent };
}

/** Invalidate everything task-shaped after a mutation; cheap at this scale. */
function useInvalidateTasks() {
	const queryClient = useQueryClient();
	return () => {
		queryClient.invalidateQueries({ queryKey: ["tasks"] });
		queryClient.invalidateQueries({ queryKey: ["projects"] });
		queryClient.invalidateQueries({ queryKey: ["reminders"] });
		queryClient.invalidateQueries({ queryKey: ["completions"] });
	};
}

export function useTaskMutations() {
	const invalidate = useInvalidateTasks();

	const completeTask = useMutation({
		mutationFn: (task: Task) =>
			task.status === "completed"
				? api.uncompleteTask(task.id)
				: api.completeTask(task.id),
		onSuccess: (_data, task) =>
			recordUndo(
				task.status === "completed"
					? { kind: "task_reopen", taskId: task.id, label: task.title }
					: { kind: "task_complete", taskId: task.id, label: task.title },
			),
		onSettled: invalidate,
	});

	const deleteTask = useMutation({
		mutationFn: (task: Task) => api.deleteTask(task.id),
		onSuccess: (_data, task) =>
			recordUndo({ kind: "task_delete", taskId: task.id, label: task.title }),
		onSettled: invalidate,
	});

	const undeleteTask = useMutation({
		mutationFn: (taskId: number) => api.undeleteTask(taskId),
		onSettled: invalidate,
	});

	const createTask = useMutation({
		mutationFn: (input: Parameters<typeof api.createTask>[0]) =>
			api.createTask(input),
		onSuccess: (task) =>
			recordUndo({ kind: "task_create", taskId: task.id, label: task.title }),
		onSettled: invalidate,
	});

	const updateTask = useMutation({
		mutationFn: ({
			taskId,
			input,
		}: {
			taskId: number;
			input: Parameters<typeof api.updateTask>[1];
			before?: Task;
		}) => api.updateTask(taskId, input),
		onSuccess: (_data, { taskId, before }) => {
			if (before)
				recordUndo({
					kind: "task_update",
					taskId,
					label: before.title,
					before: snapshotTaskFields(before),
				});
		},
		onSettled: invalidate,
	});

	const planDay = useMutation({
		mutationFn: ({ day, taskIds }: { day: string; taskIds: number[] }) =>
			api.planDay(day, taskIds),
		onSettled: invalidate,
	});

	// Focus is deliberately not on the undo stack: it is ephemeral, and putting
	// it there would make `u` un-focus instead of undoing real work.
	const startTask = useMutation({
		mutationFn: (taskId: number) => api.startTask(taskId),
		onSettled: invalidate,
	});

	const stopTask = useMutation({
		mutationFn: (taskId: number) => api.stopTask(taskId),
		onSettled: invalidate,
	});

	return {
		completeTask,
		deleteTask,
		undeleteTask,
		createTask,
		updateTask,
		planDay,
		startTask,
		stopTask,
	};
}

export function useDayLog(day: string) {
	return useQuery({
		queryKey: keys.dayLog(day),
		queryFn: () => api.getDayLog(day),
	});
}

export function useDayLogMutations() {
	const invalidate = useInvalidateTasks();

	const markPlanned = useMutation({
		mutationFn: (day: string) => api.markDayPlanned(day),
		onSettled: invalidate,
	});

	const markClosed = useMutation({
		mutationFn: (day: string) => api.markDayClosed(day),
		onSettled: invalidate,
	});

	return { markPlanned, markClosed };
}

export function useProjectMutations() {
	const queryClient = useQueryClient();
	const invalidate = () => {
		queryClient.invalidateQueries({ queryKey: keys.projects });
		queryClient.invalidateQueries({ queryKey: ["tasks"] });
	};

	const createProject = useMutation({
		mutationFn: (input: Parameters<typeof api.createProject>[0]) =>
			api.createProject(input),
		onSettled: invalidate,
	});

	const updateProject = useMutation({
		mutationFn: ({
			projectId,
			input,
		}: {
			projectId: number;
			input: Parameters<typeof api.updateProject>[1];
		}) => api.updateProject(projectId, input),
		onSettled: invalidate,
	});

	const deleteProject = useMutation({
		mutationFn: (projectId: number) => api.deleteProject(projectId),
		onSettled: invalidate,
	});

	const reorderProjects = useMutation({
		mutationFn: (projectIds: number[]) => api.reorderProjects(projectIds),
		onMutate: async (projectIds: number[]) => {
			await queryClient.cancelQueries({ queryKey: keys.projects });
			const previous = queryClient.getQueryData<Project[]>(keys.projects);
			if (previous) {
				const byId = new Map(previous.map((p) => [p.id, p]));
				const reordered = projectIds
					.map((id) => byId.get(id))
					.filter((p): p is Project => p !== undefined);
				// Keep any projects not in the reorder list (e.g. inbox) in place.
				const untouched = previous.filter((p) => !projectIds.includes(p.id));
				queryClient.setQueryData<Project[]>(keys.projects, [
					...untouched.filter((p) => p.isInbox),
					...reordered,
					...untouched.filter((p) => !p.isInbox),
				]);
			}
			return { previous };
		},
		onError: (_err, _ids, context) => {
			if (context?.previous) {
				queryClient.setQueryData(keys.projects, context.previous);
			}
		},
		onSettled: invalidate,
	});

	return { createProject, updateProject, deleteProject, reorderProjects };
}

export function useGoalMutations() {
	const queryClient = useQueryClient();
	const invalidate = () =>
		queryClient.invalidateQueries({ queryKey: ["goals"] });

	const createGoal = useMutation({
		mutationFn: (input: Parameters<typeof api.createGoal>[0]) =>
			api.createGoal(input),
		onSuccess: (goal) =>
			recordUndo({ kind: "goal_create", goalId: goal.id, label: goal.title }),
		onSettled: invalidate,
	});

	const updateGoal = useMutation({
		mutationFn: ({
			goalId,
			input,
		}: {
			goalId: number;
			input: Parameters<typeof api.updateGoal>[1];
			before?: { title?: string; done?: boolean };
			label?: string;
		}) => api.updateGoal(goalId, input),
		onSuccess: (_data, { goalId, before, label }) => {
			if (before)
				recordUndo({
					kind: "goal_update",
					goalId,
					label: label ?? "goal",
					before,
				});
		},
		onSettled: invalidate,
	});

	const deleteGoal = useMutation({
		mutationFn: (goal: Goal) => api.deleteGoal(goal.id),
		onSuccess: (_data, goal) =>
			recordUndo({
				kind: "goal_delete",
				label: goal.title,
				snapshot: snapshotGoal(goal),
			}),
		onSettled: invalidate,
	});

	return { createGoal, updateGoal, deleteGoal };
}

export function useReminderMutations() {
	const queryClient = useQueryClient();
	const invalidate = () =>
		queryClient.invalidateQueries({ queryKey: ["reminders"] });

	const createReminder = useMutation({
		mutationFn: ({ taskId, remindAt }: { taskId: number; remindAt: string }) =>
			api.createReminder(taskId, { remindAt }),
		onSuccess: (reminder) =>
			recordUndo({
				kind: "reminder_create",
				reminderId: reminder.id,
				label: "reminder",
			}),
		onSettled: invalidate,
	});

	const deleteReminder = useMutation({
		mutationFn: (reminder: Reminder) => api.deleteReminder(reminder.id),
		onSuccess: (_data, reminder) =>
			recordUndo({
				kind: "reminder_delete",
				label: "reminder",
				taskId: reminder.taskId,
				remindAt: reminder.remindAt,
			}),
		onSettled: invalidate,
	});

	const dismissReminder = useMutation({
		mutationFn: (reminderId: number) => api.dismissReminder(reminderId),
		onSettled: invalidate,
	});

	const snoozeReminder = useMutation({
		mutationFn: ({
			reminderId,
			...input
		}: {
			reminderId: number;
			preset: SnoozePreset;
			customMinutes?: number;
		}) => api.snoozeReminder(reminderId, input),
		onSettled: invalidate,
	});

	// Completing hides the reminder (closed tasks are filtered out server-side),
	// and undo reopens the task, which brings the reminder back with it.
	const completeFromReminder = useMutation({
		mutationFn: ({ taskId }: { taskId: number; title: string }) =>
			api.completeTask(taskId),
		onSuccess: (_data, { taskId, title }) =>
			recordUndo({ kind: "task_complete", taskId, label: title }),
		onSettled: () => {
			invalidate();
			queryClient.invalidateQueries({ queryKey: ["tasks"] });
			queryClient.invalidateQueries({ queryKey: ["projects"] });
			queryClient.invalidateQueries({ queryKey: ["completions"] });
		},
	});

	return {
		createReminder,
		deleteReminder,
		dismissReminder,
		snoozeReminder,
		completeFromReminder,
	};
}

export function useSettingsMutations() {
	const queryClient = useQueryClient();
	const updateSettings = useMutation({
		mutationFn: (input: Parameters<typeof api.updateSettings>[0]) =>
			api.updateSettings(input),
		onSettled: () => queryClient.invalidateQueries({ queryKey: keys.settings }),
	});
	return { updateSettings };
}

export function usePeople() {
	return useQuery({ queryKey: keys.people, queryFn: () => api.listPeople() });
}

export function useCheckins(taskId: number) {
	return useQuery({
		queryKey: keys.checkins(taskId),
		queryFn: () => api.listCheckins(taskId),
	});
}

export function usePeopleMutations() {
	const queryClient = useQueryClient();
	const createPerson = useMutation({
		mutationFn: (input: Parameters<typeof api.createPerson>[0]) =>
			api.createPerson(input),
		onSettled: () => queryClient.invalidateQueries({ queryKey: keys.people }),
	});
	const addCheckin = useMutation({
		mutationFn: ({
			taskId,
			input,
		}: {
			taskId: number;
			input: Parameters<typeof api.addCheckin>[1];
		}) => api.addCheckin(taskId, input),
		onSettled: (_r, _e, { taskId }) =>
			queryClient.invalidateQueries({ queryKey: keys.checkins(taskId) }),
	});
	return { createPerson, addCheckin };
}
