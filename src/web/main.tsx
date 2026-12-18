import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	createRootRoute,
	createRoute,
	createRouter,
	RouterProvider,
	redirect,
} from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { AppShell } from "./components/AppShell";
import { LoginGate } from "./components/LoginGate";
import { HotkeyProvider } from "./lib/hotkeys";
import { registerServiceWorker } from "./lib/push";
import { UiProvider } from "./state/ui";
import { CalendarView } from "./views/CalendarView";
import { ListView } from "./views/ListView";
import { LogbookView } from "./views/LogbookView";
import { PlanningView } from "./views/PlanningView";
import { RemindersView } from "./views/RemindersView";
import { SettingsView } from "./views/SettingsView";
import {
	CompletedView,
	DeletedView,
	InboxView,
	OverdueView,
	PriorityView,
	ProjectView,
	RecurringView,
	SearchView,
	SomedayView,
	TodayView,
} from "./views/SimpleViews";
import { WaitingOnView } from "./views/WaitingOnView";
import "@fontsource-variable/dm-sans/opsz.css";
import "./styles.css";
import { startTitlebarSync } from "./lib/titlebar";

// No polling and no refetch-on-focus by default. A screen mounts around nine
// queries, each a full table read, so a global 30s interval meant ~1.3M D1 rows
// read per day per open window whether or not anything had changed. ChangeWatcher
// polls a single-integer version endpoint instead and invalidates everything
// only when the server reports a real write.
const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			refetchOnWindowFocus: false,
			refetchInterval: false,
			staleTime: 60_000,
		},
	},
});

// LoginGate wraps AppShell rather than living inside it, so none of the app's
// hooks, hotkeys, or polling queries run while locked out. It renders its
// children straight through when no password is configured.
const rootRoute = createRootRoute({
	component: () => (
		<LoginGate>
			<AppShell />
		</LoginGate>
	),
});

const routes = [
	createRoute({
		getParentRoute: () => rootRoute,
		path: "/",
		beforeLoad: () => {
			throw redirect({ to: "/today" });
		},
	}),
	createRoute({
		getParentRoute: () => rootRoute,
		path: "/today",
		component: TodayView,
	}),
	createRoute({
		getParentRoute: () => rootRoute,
		path: "/inbox",
		component: InboxView,
	}),
	createRoute({
		getParentRoute: () => rootRoute,
		path: "/planning",
		component: PlanningView,
	}),
	createRoute({
		getParentRoute: () => rootRoute,
		path: "/calendar",
		component: CalendarView,
	}),
	createRoute({
		getParentRoute: () => rootRoute,
		path: "/waiting",
		component: WaitingOnView,
	}),
	createRoute({
		getParentRoute: () => rootRoute,
		path: "/list",
		component: ListView,
	}),
	createRoute({
		getParentRoute: () => rootRoute,
		path: "/overdue",
		component: OverdueView,
	}),
	createRoute({
		getParentRoute: () => rootRoute,
		path: "/priority",
		component: PriorityView,
	}),
	createRoute({
		getParentRoute: () => rootRoute,
		path: "/completed",
		component: CompletedView,
	}),
	createRoute({
		getParentRoute: () => rootRoute,
		path: "/logbook",
		component: LogbookView,
	}),
	createRoute({
		getParentRoute: () => rootRoute,
		path: "/deleted",
		component: DeletedView,
	}),
	createRoute({
		getParentRoute: () => rootRoute,
		path: "/reminders",
		component: RemindersView,
	}),
	createRoute({
		getParentRoute: () => rootRoute,
		path: "/someday",
		component: SomedayView,
	}),
	createRoute({
		getParentRoute: () => rootRoute,
		path: "/recurring",
		component: RecurringView,
	}),
	createRoute({
		getParentRoute: () => rootRoute,
		path: "/settings",
		component: SettingsView,
	}),
	createRoute({
		getParentRoute: () => rootRoute,
		path: "/search",
		component: SearchView,
	}),
	createRoute({
		getParentRoute: () => rootRoute,
		path: "/projects/$projectId",
		component: ProjectView,
	}),
];

const router = createRouter({ routeTree: rootRoute.addChildren(routes) });

declare module "@tanstack/react-router" {
	interface Register {
		router: typeof router;
	}
}

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Missing #root element");

registerServiceWorker();

startTitlebarSync();

createRoot(rootElement).render(
	<StrictMode>
		<QueryClientProvider client={queryClient}>
			<HotkeyProvider>
				<UiProvider>
					<RouterProvider router={router} />
				</UiProvider>
			</HotkeyProvider>
		</QueryClientProvider>
	</StrictMode>,
);
