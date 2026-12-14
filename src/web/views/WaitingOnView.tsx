import { TaskListView } from "../components/TaskListView";
import { usePeople, useTasks } from "../lib/queries";
import { groupWaiting, SECTION_TITLES } from "../lib/waiting-on";
import { ViewTitle } from "./SimpleViews";

/** Everything handed to someone else, people and agents, in the order to act on it. */
export function WaitingOnView() {
	const { data: delegated = [] } = useTasks({
		status: "open",
		delegateStatus: "any",
	});
	const { data: people = [] } = usePeople();
	const { tasks, labels, counts } = groupWaiting(delegated, people, new Date());

	return (
		<>
			<ViewTitle title="Waiting on" count={tasks.length} />
			<div className="workspace-page !py-0 flex flex-wrap gap-x-4 text-xs text-muted">
				{(
					Object.keys(SECTION_TITLES) as Array<keyof typeof SECTION_TITLES>
				).map((k) => (
					<span key={k}>
						{SECTION_TITLES[k]}: <b className="text-foreground">{counts[k]}</b>
					</span>
				))}
			</div>
			<TaskListView
				tasks={tasks}
				sectionLabels={labels}
				emptyMessage="Nothing delegated. Open a task and choose Delegate to a person."
			/>
		</>
	);
}
