# Delegate Tasks to People

## Recommendation

Treat "delegated to a person" as an overlay on an open task, the same way the
AI delegation in `0007_task_delegation.sql` works. The task stays yours and
stays in its project. It gains an owner (the person doing it), a follow-up
date, and a short log of check-ins. A dedicated **Waiting on** view groups
these tasks by person, so a 1:1 or a Slack nudge becomes one glance.

The task is done only when you mark it done. The person finishing their part
moves it to **Review**, the same review step the AI delegation uses. This keeps
"they said it's done" separate from "I checked it's done".

## Ideas taken from other tools

| Source | Idea | Use here |
|---|---|---|
| Things / OmniFocus | "Waiting for" tag with a review date | `follow_up_at` drives a "Nudge today" list |
| GTD | Waiting-for list reviewed weekly | Weekly review section in Waiting on |
| Linear | Assignee + status columns, cycle view | Group by person, status pills |
| Jira / GitHub | Activity timeline on the issue | Check-in log on the task |
| Asana | "Ask for an update" | One-click nudge that copies a Slack or email draft |
| Todoist | Comments with dates | Check-ins are dated notes |

## States

`open` (mine) -> `delegated` (with a person) -> `review` (they report done)
-> `completed` (I confirmed). `delegated` can also go `blocked`, which reuses
the blocked-reason idea from `blocked-tasks.md`.

## Data model

New migration `0008_people_delegation.sql`:

- `people`: `id`, `name`, `handle` (Slack or email, optional), `created_at`, `updated_at`.
- `tasks`: add `delegate_person_id` (FK to `people`), `delegated_at`, `follow_up_at`.
  Reuse `delegate_status` (`delegated` / `review`). `delegate_agent` stays for AI.
- `task_checkins`: `id`, `task_id`, `kind` (`nudge` | `update` | `handoff` | `review`), `note`, `created_at`.

## Views and flows

1. **Delegate dialog** from the task editor and with the `D` key: person
   (type to search or create), follow-up date (default: 3 working days),
   optional "what done looks like" note.
2. **Waiting on view**: three sections in order: *Nudge today* (follow-up date
   passed), *Ready to review*, *In progress*. Each grouped by person, with age
   ("delegated 6 days ago").
3. **Task detail**: owner chip, follow-up date, check-in timeline, buttons:
   *Log update*, *Nudge* (copies a draft message, pushes follow-up by N days),
   *Mark ready for review*, *Confirm done*, *Take back*.
4. **Reminders**: a follow-up date creates a normal reminder, so push
   notifications work with no new code path.
5. **MCP**: `delegate_task`, `log_checkin`, and a `person` filter on
   `list_tasks`, so `/weekly-plan` and 1:1 prep can ask "what is Sam holding?".

## Phases

1. Migration, repos, API, tests. About half a day. **Done.**
2. Delegate dialog and task detail timeline. About half a day. **Done.**
3. Waiting on view with the three sections. About 3 hours. **Done.**
4. Nudge drafts (Slack and email text), reminders, MCP tools. About 3 hours. **Done.**

## Out of scope for v1

- Sending messages for you. Nudge copies a draft; you send it.
- Shared access for the other person. They never see finish-em.
- Syncing to Jira assignees.
