import { useQueryClient } from "@tanstack/react-query";
import {
	Outlet,
	useNavigate,
	useRouter,
	useRouterState,
} from "@tanstack/react-router";
import { format } from "date-fns";
import {
	ChevronLeft,
	Moon,
	MoreHorizontal,
	PanelLeftOpen,
	Plus,
	Search,
	Sun,
	X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Toaster } from "sonner";

import { Button } from "@/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

import { cn } from "../lib/cn";
import { useHotkeyScope } from "../lib/hotkeys";
import { useUndo } from "../lib/undo";
import { useIsMobile } from "../lib/use-is-mobile";
import { MAX_SIDEBAR_WIDTH, MIN_SIDEBAR_WIDTH, useUi } from "../state/ui";
import { ChangeWatcher } from "./ChangeWatcher";
import { CloseDayDialog } from "./CloseDayDialog";
import { CommandPalette } from "./CommandPalette";
import { HelpDialog } from "./HelpDialog";
import { Kbd } from "./Kbd";
import { MissedRemindersBanner } from "./MissedReminders";
import { MOBILE_NAV_PATHS, MobileNav } from "./MobileNav";
import { PlanDayDialog } from "./PlanDayDialog";
import { ProjectDialog } from "./ProjectDialog";
import { QuickAdd } from "./QuickAdd";
import { ReminderWatcher } from "./ReminderWatcher";
import { Sidebar } from "./Sidebar";
import { StatusBar } from "./StatusBar";
import { TaskEditDialog } from "./TaskEditDialog";

const VIEW_KEYS = ["/today", "/inbox", "/planning", "/waiting", "/completed"];

function ResizeHandle() {
	const ui = useUi();
	const handleRef = useRef<HTMLHRElement>(null);
	const startXRef = useRef(0);
	const startWidthRef = useRef(0);

	useEffect(() => {
		const el = handleRef.current;
		if (!el) return;

		const onMouseDown = (e: MouseEvent) => {
			e.preventDefault();
			startXRef.current = e.clientX;
			startWidthRef.current = ui.sidebarWidth;
			document.body.style.userSelect = "none";
			document.body.style.cursor = "col-resize";
			document.body.dataset.sidebarResizing = "true";

			const onMouseMove = (e: MouseEvent) => {
				const delta = e.clientX - startXRef.current;
				ui.setSidebarWidth(startWidthRef.current + delta);
			};

			const onMouseUp = () => {
				document.body.style.userSelect = "";
				document.body.style.cursor = "";
				delete document.body.dataset.sidebarResizing;
				document.removeEventListener("mousemove", onMouseMove);
				document.removeEventListener("mouseup", onMouseUp);
			};

			document.addEventListener("mousemove", onMouseMove);
			document.addEventListener("mouseup", onMouseUp);
		};

		el.addEventListener("mousedown", onMouseDown);
		return () => el.removeEventListener("mousedown", onMouseDown);
	}, [ui]);

	return (
		<hr
			ref={handleRef}
			aria-label="Resize sidebar"
			aria-orientation="vertical"
			aria-valuemin={MIN_SIDEBAR_WIDTH}
			aria-valuemax={MAX_SIDEBAR_WIDTH}
			aria-valuenow={ui.sidebarWidth}
			tabIndex={0}
			onKeyDown={(event) => {
				if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
				event.preventDefault();
				ui.setSidebarWidth(
					ui.sidebarWidth + (event.key === "ArrowRight" ? 16 : -16),
				);
			}}
			className="sidebar-resize relative z-20 m-0 h-auto self-stretch border-0 w-px shrink-0 cursor-col-resize bg-border/50 transition-colors before:absolute before:inset-y-0 before:-left-1 before:w-2 before:content-[''] hover:bg-accent active:bg-accent"
		/>
	);
}

export function projectIdFromPath(pathname: string): number | undefined {
	const match = /^\/projects\/(\d+)\/?$/.exec(pathname);
	return match ? Number(match[1]) : undefined;
}

export function AppShell() {
	const ui = useUi();
	const navigate = useNavigate();
	const router = useRouter();
	const queryClient = useQueryClient();
	const { undoLast } = useUndo();
	const searchRef = useRef<HTMLInputElement>(null);
	const pathname = useRouterState({ select: (s) => s.location.pathname });
	const isMobile = useIsMobile();
	const [drawerOpen, setDrawerOpen] = useState(false);
	const [searchOpen, setSearchOpen] = useState(false);
	useEffect(() => {
		if (searchOpen) searchRef.current?.focus();
	}, [searchOpen]);

	// Anything that isn't a bottom-nav destination is a detail route the user
	// needs a way out of.
	const routeProjectId = projectIdFromPath(pathname);
	const quickAddHere = () =>
		ui.openQuickAdd(routeProjectId ? { projectId: routeProjectId } : {});
	const canGoBack = !MOBILE_NAV_PATHS.includes(pathname) && pathname !== "/";

	// Close the drawer on navigation, so tapping a link doesn't leave it covering
	// the view it just navigated to.
	// biome-ignore lint/correctness/useExhaustiveDependencies: pathname is the trigger, not a value the effect reads
	useEffect(() => {
		setDrawerOpen(false);
	}, [pathname]);

	// Hotkeys are meaningless on a touch device, and leaving the listeners
	// attached means an external keyboard types into scopes with no visible
	// affordance for them.
	const hotkeysEnabled = !isMobile;

	useHotkeyScope(
		{
			a: quickAddHere,
			p: () => ui.setPlanDayOpen(true),
			w: () => ui.setCloseDayOpen(true),
			"shift+a": () => ui.openQuickAdd(),
			"shift+p": () => ui.openProjectDialog({ mode: "create" }),
			"/": () => setSearchOpen(true),
			"?": () => ui.setHelpOpen(!ui.helpOpen),
			"mod+k": () => ui.setPaletteOpen(!ui.paletteOpen),
			"mod+z": () => void undoLast(),
			u: () => void undoLast(),
			"\\": () => ui.toggleSidebarCollapsed(),
			r: () => void queryClient.invalidateQueries(),
			...Object.fromEntries(
				VIEW_KEYS.map((to, index) => [
					String(index + 1),
					() => navigate({ to }),
				]),
			),
		},
		{ enabled: hotkeysEnabled },
	);

	// mod+k must also work while typing in inputs
	useHotkeyScope(
		{
			"mod+k": () => ui.setPaletteOpen(!ui.paletteOpen),
		},
		{ allowInInput: true, enabled: hotkeysEnabled },
	);

	return (
		<div
			className={cn(
				"flex h-full",
				ui.editingTask && "has-task-editor",
				ui.sidebarCollapsed && "sidebar-collapsed",
			)}
		>
			{isMobile ? null : ui.sidebarCollapsed ? (
				// Collapsed hides the sidebar outright; the toggle stays in the
				// window's top-left corner, beside the macOS window buttons.
				<button
					type="button"
					aria-label="Show sidebar"
					aria-expanded={false}
					onClick={ui.toggleSidebarCollapsed}
					className="sidebar-corner-toggle flex size-9 items-center justify-center rounded-lg text-muted hover:bg-surface"
				>
					<PanelLeftOpen className="size-[18px]" />
				</button>
			) : (
				<>
					<Sidebar />
					<ResizeHandle />
				</>
			)}
			<div className="flex min-w-0 flex-1 flex-col">
				{/* pt is max(), not pt-safe: pt-safe sets padding-top to the safe-area
				    inset outright, which is 0 everywhere except iOS and so leaves the
				    search row jammed against the top of the window. */}
				<header className="app-header workspace-content flex min-h-[64px] shrink-0 items-center gap-2 pt-[max(0.75rem,env(safe-area-inset-top))] pb-1 md:min-h-[56px] md:gap-3 md:pt-2 md:pb-2">
					{!isMobile && (
						<button
							type="button"
							aria-label="Show navigation"
							onClick={ui.toggleSidebarCollapsed}
							className="sidebar-reveal size-11 md:size-9 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-surface"
						>
							<PanelLeftOpen className="size-5" />
						</button>
					)}
					{isMobile && canGoBack && (
						<button
							type="button"
							aria-label="Back"
							onClick={() => router.history.back()}
							className="flex size-11 md:size-9 shrink-0 items-center justify-center text-muted"
						>
							<ChevronLeft className="size-5" />
						</button>
					)}
					{searchOpen ? (
						<>
							<Search className="size-4 shrink-0 text-muted" />
							<input
								ref={searchRef}
								value={ui.search}
								aria-label="Search tasks"
								placeholder="Search tasks"
								className="min-w-0 flex-1 bg-transparent text-base outline-none md:text-sm"
								onChange={(e) => {
									ui.setSearch(e.target.value);
									if (pathname !== "/search") navigate({ to: "/search" });
								}}
								onKeyDown={(e) => {
									if (e.key === "Escape") {
										ui.setSearch("");
										setSearchOpen(false);
										navigate({ to: "/today" });
									}
								}}
							/>
							<button
								type="button"
								aria-label="Close search"
								onClick={() => {
									setSearchOpen(false);
									ui.setSearch("");
									if (pathname === "/search") navigate({ to: "/today" });
								}}
								className="flex size-11 md:size-9 items-center justify-center text-muted"
							>
								<X className="size-4" />
							</button>
						</>
					) : (
						<>
							<span className="min-w-0 flex-1 truncate text-xs text-muted">
								{isMobile ? (
									<span>{format(new Date(), "EEEE, d MMMM")}</span>
								) : null}
							</span>
							{!isMobile && (
								<Button
									onClick={quickAddHere}
									className="h-[42px] text-xs md:h-9"
								>
									<Plus className="size-4" />
									New task
									<Kbd className="border-accent-foreground/30 text-accent-foreground/70">
										A
									</Kbd>
								</Button>
							)}
							<button
								type="button"
								aria-label="Search tasks"
								aria-keyshortcuts="/"
								title="Search (/)"
								onClick={() => setSearchOpen(true)}
								className="flex size-11 md:size-9 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-surface"
							>
								<Search className="size-[18px]" />
							</button>
							<Popover>
								<PopoverTrigger asChild>
									<button
										type="button"
										aria-label="Day actions"
										className="-mr-3 flex size-11 md:size-9 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-surface"
									>
										<MoreHorizontal className="size-[18px]" />
									</button>
								</PopoverTrigger>
								<PopoverContent
									align="end"
									className="w-48 rounded-2xl bg-surface-raised p-2"
								>
									<div className="flex flex-col">
										<button
											type="button"
											onClick={() => ui.setPlanDayOpen(true)}
											className="flex min-h-11 md:min-h-9 items-center justify-between rounded-lg px-3 text-left text-sm hover:bg-surface"
										>
											Plan day
											<Kbd>P</Kbd>
										</button>
										<button
											type="button"
											onClick={() => ui.setCloseDayOpen(true)}
											className="flex min-h-11 md:min-h-9 items-center justify-between rounded-lg px-3 text-left text-sm hover:bg-surface"
										>
											Close day
											<Kbd>W</Kbd>
										</button>
										<button
											type="button"
											onClick={() => ui.toggleTheme()}
											className="flex min-h-11 md:min-h-9 items-center gap-2 rounded-lg px-3 text-left text-sm hover:bg-surface"
										>
											{ui.theme === "dark" ? (
												<Sun className="size-4" />
											) : (
												<Moon className="size-4" />
											)}
											Switch to {ui.theme === "dark" ? "light" : "dark"}
										</button>
										{!isMobile && (
											<button
												type="button"
												onClick={() => ui.setHelpOpen(true)}
												className="flex min-h-11 md:min-h-9 items-center justify-between rounded-lg px-3 text-left text-sm hover:bg-surface"
											>
												Keyboard shortcuts
												<Kbd>?</Kbd>
											</button>
										)}
									</div>
								</PopoverContent>
							</Popover>
						</>
					)}
				</header>
				<MissedRemindersBanner />
				<div className="flex min-h-0 flex-1">
					<main className="workspace-content flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain">
						<Outlet />
					</main>
				</div>
				{isMobile ? null : (
					<>
						<Separator />
						<StatusBar />
					</>
				)}
				{isMobile ? (
					<MobileNav
						pathname={pathname}
						onOpenMenu={() => setDrawerOpen(true)}
						onQuickAdd={quickAddHere}
					/>
				) : null}
			</div>
			{/* Beside the whole content column, not inside it, so the panel runs
			    the full window height instead of starting under the header. */}
			<TaskEditDialog />

			{isMobile ? (
				<Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
					<SheetContent
						side="left"
						showClose={false}
						className="h-dvh rounded-none p-0 pt-safe pb-safe"
						aria-describedby={undefined}
					>
						<SheetTitle className="sr-only">Navigation</SheetTitle>
						<Sidebar variant="drawer" />
					</SheetContent>
				</Sheet>
			) : null}

			<QuickAdd />
			<PlanDayDialog />
			<CloseDayDialog />
			<ProjectDialog />
			{isMobile ? null : <HelpDialog />}
			<CommandPalette />
			<ChangeWatcher />
			<ReminderWatcher />
			<Toaster
				className="app-toaster"
				theme={ui.theme}
				position={isMobile ? "top-center" : "bottom-right"}
				mobileOffset={{
					top: "max(4.5rem, calc(env(safe-area-inset-top) + 4rem))",
				}}
			/>
		</div>
	);
}
