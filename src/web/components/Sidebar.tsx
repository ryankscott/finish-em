import {
	closestCenter,
	DndContext,
	MouseSensor,
	TouchSensor,
	useSensor,
	useSensors,
} from "@dnd-kit/core";
import {
	SortableContext,
	useSortable,
	verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { endOfDay, startOfDay } from "date-fns";
import {
	ArrowDown,
	ArrowUp,
	Bell,
	BookOpen,
	CalendarClock,
	CalendarDays,
	CheckCircle2,
	ChevronRight,
	Flag,
	Hourglass,
	Inbox,
	Moon,
	MoreHorizontal,
	PanelLeftClose,
	Pencil,
	Plus,
	RefreshCw,
	Settings,
	Star,
	Sun,
	Table2,
	Trash2,
} from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";

import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { isOverdueTask } from "@/lib/datetime";
import type { Project } from "@/server/types";
import { cn } from "../lib/cn";
import { reorderProjectIds } from "../lib/project-order";
import {
	useDeletedTasks,
	useDueReminders,
	useProjectMutations,
	useProjects,
	useTasks,
} from "../lib/queries";
import { waitingSection } from "../lib/waiting-on";
import { useUi } from "../state/ui";
import { ConfirmDialog } from "./ConfirmDialog";
import { Kbd } from "./Kbd";

function NavLink({
	to,
	icon,
	label,
	count,
	alert,
	active,
	isDrawer,
	shortcut,
}: {
	to: string;
	icon: React.ReactNode;
	label: string;
	count?: number;
	/** Shows the count as a red badge: something needs attention now. */
	alert?: boolean;
	active: boolean;
	isDrawer?: boolean;
	shortcut?: string;
}) {
	return (
		<Link
			to={to}
			aria-label={label}
			aria-current={active ? "page" : undefined}
			aria-keyshortcuts={shortcut}
			className={cn(
				"group relative flex items-center gap-2.5 rounded-xl text-heading",
				"px-3",
				// The drawer is a touch surface with no hover state, so rows get
				// a real tap target instead of the dense desktop row height.
				"min-h-11 py-2.5 md:min-h-9 md:py-1.5",
				active ? "bg-accent-soft text-accent" : "text-muted hover:bg-surface",
			)}
		>
			{icon}
			<span className="truncate">{label}</span>
			{shortcut && !isDrawer ? (
				<Kbd className="ml-auto opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none">
					{shortcut}
				</Kbd>
			) : null}
			{count !== undefined && count > 0 ? (
				<span
					className={cn(
						"ml-auto text-xs",
						alert
							? "rounded-full bg-p1 px-1.5 font-semibold text-background"
							: "text-muted",
					)}
				>
					{count}
				</span>
			) : null}
		</Link>
	);
}

function preventProjectDropNavigation() {
	// dnd-kit stops the release click from bubbling, but links still have a
	// native navigation action unless the click's default is prevented.
	const preventClick = (event: MouseEvent) => {
		if (
			event.detail > 0 &&
			event.target instanceof Element &&
			event.target.closest("[data-project-id] a")
		) {
			event.preventDefault();
		}
	};
	window.addEventListener("click", preventClick, true);
	window.setTimeout(
		() => window.removeEventListener("click", preventClick, true),
		50,
	);
}

function ProjectNavLink({
	project,
	count,
	active,
	disabled,
	instructionsId,
	canMoveUp,
	canMoveDown,
	onMove,
}: {
	project: Project;
	count: number;
	active: boolean;
	disabled: boolean;
	instructionsId: string;
	canMoveUp: boolean;
	canMoveDown: boolean;
	onMove: (direction: -1 | 1) => void;
}) {
	const ui = useUi();
	const navigate = useNavigate();
	const pathname = useRouterState({ select: (s) => s.location.pathname });
	const { deleteProject } = useProjectMutations();
	const [confirmOpen, setConfirmOpen] = useState(false);
	const [menuOpen, setMenuOpen] = useState(false);
	const {
		listeners,
		setNodeRef,
		setActivatorNodeRef,
		transform,
		transition,
		isDragging,
	} = useSortable({ id: project.id, disabled });
	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: native controls handle activation; the row keeps those keys out of the global shortcuts.
		<div
			ref={setNodeRef}
			data-project-id={project.id}
			onKeyDown={(event) => {
				if (
					(event.key === "Enter" || event.key === " ") &&
					event.target instanceof Element &&
					event.target.closest("a, button")
				) {
					event.stopPropagation();
				}
			}}
			style={{
				transform: CSS.Transform.toString(transform),
				transition,
				zIndex: isDragging ? 10 : undefined,
			}}
			className={cn(
				"relative flex min-h-[52px] shrink-0 items-center gap-1 rounded-xl px-1 text-heading",
				active ? "bg-accent-soft text-accent" : "text-muted hover:bg-surface",
				isDragging && "bg-accent-soft shadow-md ring-1 ring-accent",
			)}
		>
			<Link
				ref={setActivatorNodeRef}
				{...listeners}
				to="/projects/$projectId"
				params={{ projectId: String(project.id) }}
				draggable={false}
				aria-current={active ? "page" : undefined}
				aria-describedby={instructionsId}
				className={cn(
					"flex min-h-11 md:min-h-9 min-w-0 flex-1 select-none items-center gap-2 py-2 pl-2 [-webkit-touch-callout:none]",
					!disabled && "[@media(pointer:fine)]:cursor-grab",
					isDragging && "[@media(pointer:fine)]:cursor-grabbing",
				)}
			>
				<span className="flex w-4 shrink-0 items-center justify-center text-sm">
					{project.emoji ?? <span className="size-1.5 rounded-full bg-muted" />}
				</span>
				<span className="min-w-0 flex-1 break-words leading-relaxed">
					{project.name}
				</span>
				{count > 0 && (
					<span className="shrink-0 text-xs tabular-nums">{count}</span>
				)}
			</Link>
			<Popover open={menuOpen} onOpenChange={setMenuOpen}>
				<PopoverTrigger asChild>
					<button
						type="button"
						aria-label={`Actions for project ${project.name}`}
						className="flex min-h-11 md:min-h-9 w-7 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-raised [@media(pointer:coarse)]:w-11"
					>
						<MoreHorizontal className="size-4" />
					</button>
				</PopoverTrigger>
				<PopoverContent
					align="start"
					className="w-44 rounded-xl bg-surface-raised p-1"
				>
					<button
						type="button"
						onClick={() => {
							setMenuOpen(false);
							ui.openProjectDialog({ mode: "edit", project });
						}}
						className="flex min-h-11 md:min-h-9 w-full items-center gap-2 rounded-lg px-3 text-left text-xs hover:bg-surface"
					>
						<Pencil className="size-3.5" />
						Edit project
					</button>
					{(
						[
							{
								direction: -1,
								label: "Move up",
								Icon: ArrowUp,
								available: canMoveUp,
							},
							{
								direction: 1,
								label: "Move down",
								Icon: ArrowDown,
								available: canMoveDown,
							},
						] as const
					).map(({ direction, label, Icon, available }) => (
						<button
							key={direction}
							type="button"
							disabled={disabled || !available}
							onClick={() => {
								setMenuOpen(false);
								onMove(direction);
							}}
							className="flex min-h-11 md:min-h-9 w-full items-center gap-2 rounded-lg px-3 text-left text-xs enabled:hover:bg-surface disabled:opacity-40"
						>
							<Icon className="size-3.5" />
							{label}
						</button>
					))}
					<button
						type="button"
						onClick={() => {
							setMenuOpen(false);
							setConfirmOpen(true);
						}}
						className="flex min-h-11 md:min-h-9 w-full items-center gap-2 rounded-lg px-3 text-left text-xs text-p1 hover:bg-surface"
					>
						<Trash2 className="size-3.5" />
						Delete project
					</button>
				</PopoverContent>
			</Popover>
			<ConfirmDialog
				open={confirmOpen}
				onOpenChange={setConfirmOpen}
				title="Delete project"
				description={`Delete project “${project.name}”? Its tasks move to Inbox.`}
				onConfirm={() =>
					deleteProject.mutate(project.id, {
						onSuccess: () => {
							toast.success("Project deleted");
							if (pathname === `/projects/${project.id}`)
								navigate({ to: "/today" });
						},
						onError: (err) => toast.error(err.message),
					})
				}
			/>
		</div>
	);
}

/**
 * @param variant "rail" is the resizable desktop column. "drawer" is the same
 *   navigation rendered inside the mobile drawer: full width, always expanded,
 *   and without the collapse affordance, which has no meaning there.
 */
export function Sidebar({ variant = "rail" }: { variant?: "rail" | "drawer" }) {
	const ui = useUi();
	const { data: projects = [] } = useProjects();
	const { reorderProjects } = useProjectMutations();
	const pathname = useRouterState({ select: (s) => s.location.pathname });
	const instructionsId = useId();
	const [announcement, setAnnouncement] = useState("");
	const sensors = useSensors(
		useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
		useSensor(TouchSensor, {
			activationConstraint: { delay: 150, tolerance: 5 },
		}),
	);

	const now = new Date();
	// Matches what the Today view actually shows: the day's plan plus anything
	// left over from an earlier day. A badge counting due-today instead would
	// disagree with the view it links to.
	const { data: committedTasks = [] } = useTasks({
		status: "open",
		scheduledTo: endOfDay(now).toISOString(),
	});
	const { data: pastTasks = [] } = useTasks({
		status: "open",
		to: startOfDay(now).toISOString(),
	});
	const { data: openTasks = [] } = useTasks({ status: "open" });
	const { data: somedayTasks = [] } = useTasks({
		status: "open",
		someday: true,
	});
	const { data: recurringTasks = [] } = useTasks({
		status: "open",
		recurring: true,
	});
	const { data: deletedTasks = [] } = useDeletedTasks();
	const { data: delegatedTasks = [] } = useTasks({
		status: "open",
		delegateStatus: "any",
	});
	// Only what needs Ryan now: follow-ups that are due and results to check.
	const waitingCount = delegatedTasks.filter(
		(t) => waitingSection(t, now) !== "progress",
	).length;
	const { data: dueReminders = [] } = useDueReminders();

	const overdue = pastTasks.filter((t) => isOverdueTask(t, now));
	const overdueCount = overdue.length;
	// Overdue tasks already in the plan are counted by committedTasks.
	const unplannedOverdueCount = overdue.filter(
		(t) => t.scheduledAt === null,
	).length;
	const inbox = projects.find((p) => p.isInbox);
	const inboxCount = inbox
		? openTasks.filter((t) => t.projectId === inbox.id).length
		: 0;
	const projectCounts = new Map<number, number>();
	for (const task of openTasks) {
		projectCounts.set(
			task.projectId,
			(projectCounts.get(task.projectId) ?? 0) + 1,
		);
	}

	const visibleProjects = projects.filter((p) => !p.isInbox);

	const isDrawer = variant === "drawer";

	const iconClass = "size-5 shrink-0";
	return (
		<aside
			aria-label="Main navigation"
			data-collapsed="false"
			style={isDrawer ? undefined : { width: ui.sidebarWidth }}
			className={cn(
				"flex flex-col gap-0.5 overflow-y-auto overscroll-contain px-3 py-5",
				isDrawer
					? "h-full w-full"
					: "desktop-sidebar shrink-0 border-r border-border bg-sidebar transition-[width] duration-200 ease-out motion-reduce:transition-none",
			)}
		>
			{!isDrawer && (
				<div className="titlebar-row mb-3 flex justify-start px-1">
					<button
						type="button"
						aria-label="Collapse sidebar"
						aria-expanded={true}
						onClick={() => ui.toggleSidebarCollapsed()}
						className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-surface"
					>
						<PanelLeftClose className="size-[18px]" />
					</button>
				</div>
			)}
			<NavLink
				to="/today"
				icon={<Sun className={iconClass} />}
				label="Today"
				shortcut="1"
				count={committedTasks.length + unplannedOverdueCount}
				active={pathname === "/today" || pathname === "/"}
				isDrawer={isDrawer}
			/>
			<NavLink
				to="/inbox"
				icon={<Inbox className={iconClass} />}
				label="Inbox"
				shortcut="2"
				count={inboxCount}
				active={pathname === "/inbox"}
				isDrawer={isDrawer}
			/>
			<NavLink
				to="/planning"
				icon={<CalendarDays className={iconClass} />}
				label="Planning"
				shortcut="3"
				active={pathname === "/planning"}
				isDrawer={isDrawer}
			/>
			<NavLink
				to="/waiting"
				icon={<Hourglass className={iconClass} />}
				label="Waiting on"
				shortcut="4"
				count={waitingCount}
				active={pathname === "/waiting"}
				isDrawer={isDrawer}
			/>
			<NavLink
				to="/completed"
				icon={<CheckCircle2 className={iconClass} />}
				label="Completed"
				shortcut="5"
				active={pathname === "/completed"}
				isDrawer={isDrawer}
			/>
			<details
				className="group mt-1 text-muted"
				open={
					!["/", "/today", "/inbox", "/planning", "/completed"].includes(
						pathname,
					) && !pathname.startsWith("/projects")
				}
			>
				<summary className="flex list-none items-center gap-2 [&::-webkit-details-marker]:hidden min-h-11 md:min-h-9 cursor-pointer rounded-xl px-3 py-3 text-sm hover:bg-surface">
					<ChevronRight className="size-3.5 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none" />
					More views
				</summary>
				<NavLink
					to="/list"
					icon={<Table2 className={iconClass} />}
					label="List"
					active={pathname === "/list"}
					isDrawer={isDrawer}
				/>
				<NavLink
					to="/calendar"
					icon={<CalendarClock className={iconClass} />}
					label="Calendar"
					active={pathname === "/calendar"}
					isDrawer={isDrawer}
				/>
				<NavLink
					to="/recurring"
					icon={<RefreshCw className={iconClass} />}
					label="Recurring"
					count={recurringTasks.length}
					active={pathname === "/recurring"}
					isDrawer={isDrawer}
				/>
				<NavLink
					to="/overdue"
					icon={<Flag className={iconClass} />}
					label="Overdue"
					count={overdueCount}
					active={pathname === "/overdue"}
					isDrawer={isDrawer}
				/>
				<NavLink
					to="/priority"
					icon={<Star className={iconClass} />}
					label="By Priority"
					active={pathname === "/priority"}
					isDrawer={isDrawer}
				/>
				<NavLink
					to="/logbook"
					icon={<BookOpen className={iconClass} />}
					label="Logbook"
					active={pathname === "/logbook"}
					isDrawer={isDrawer}
				/>
				<NavLink
					to="/deleted"
					icon={<Trash2 className={iconClass} />}
					label="Deleted"
					count={deletedTasks.length}
					active={pathname === "/deleted"}
					isDrawer={isDrawer}
				/>
				<NavLink
					to="/reminders"
					icon={<Bell className={iconClass} />}
					label="Reminders"
					count={dueReminders.length}
					alert
					active={pathname === "/reminders"}
					isDrawer={isDrawer}
				/>
				<NavLink
					to="/someday"
					icon={<Moon className={iconClass} />}
					label="Someday"
					count={somedayTasks.length}
					active={pathname === "/someday"}
					isDrawer={isDrawer}
				/>
			</details>
			<Separator className="my-4 opacity-50" />
			<div className="mb-1 flex items-center px-3 text-xs font-semibold text-muted">
				<span>Projects</span>
				<button
					type="button"
					aria-label="New project"
					onClick={() => ui.openProjectDialog({ mode: "create" })}
					className="ml-auto text-muted hover:text-foreground"
				>
					<Plus className="h-3.5 w-3.5" />
				</button>
			</div>
			<p id={instructionsId} className="sr-only">
				Drag the project to reorder it, or use Move up and Move down in its
				actions menu.
			</p>
			<div className="sr-only" aria-live="polite">
				{announcement}
			</div>
			<DndContext
				sensors={sensors}
				collisionDetection={closestCenter}
				onDragCancel={preventProjectDropNavigation}
				onDragEnd={({ active, over }) => {
					preventProjectDropNavigation();
					if (!over || active.id === over.id || reorderProjects.isPending)
						return;
					reorderProjects.mutate(
						reorderProjectIds(
							visibleProjects,
							Number(active.id),
							Number(over.id),
						),
						{
							onError: (err) => toast.error(err.message),
							onSuccess: () => setAnnouncement("Project order saved"),
						},
					);
				}}
			>
				<SortableContext
					items={visibleProjects.map((p) => p.id)}
					strategy={verticalListSortingStrategy}
				>
					{visibleProjects.map((project, at) => (
						<ProjectNavLink
							key={project.id}
							project={project}
							count={projectCounts.get(project.id) ?? 0}
							active={pathname === `/projects/${project.id}`}
							disabled={reorderProjects.isPending}
							instructionsId={instructionsId}
							canMoveUp={at > 0}
							canMoveDown={at < visibleProjects.length - 1}
							onMove={(direction) => {
								const target = visibleProjects[at + direction];
								if (!target || reorderProjects.isPending) return;
								reorderProjects.mutate(
									reorderProjectIds(visibleProjects, project.id, target.id),
									{
										onSuccess: () =>
											setAnnouncement(
												`${project.name} moved to position ${at + direction + 1} of ${visibleProjects.length}`,
											),
										onError: (err) => toast.error(err.message),
									},
								);
							}}
						/>
					))}
				</SortableContext>
			</DndContext>
			<div className="mt-auto">
				<Separator className="my-2" />
				<NavLink
					to="/settings"
					icon={<Settings className={iconClass} />}
					label="Settings"
					active={pathname === "/settings"}
					isDrawer={isDrawer}
				/>
			</div>
		</aside>
	);
}
