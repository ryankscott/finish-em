# List view

Every task view can show its tasks as Cards or as a List (table). The
Cards/List toggle sits in the view's title row (`ViewModeToggle`, portaled
into `[data-view-actions]`) and is one choice for all views, kept per device
in `localStorage` (`finish-em:view-mode`). Logbook and Deleted stay as cards.

## What it does

- Sort by any column (click the header again to reverse). Empty cells sort last.
- Filter across visible columns, group by project, priority or status. Each view
  still decides which tasks are in the list.
- Show or hide columns. Hidden columns, sort, group and the done toggle are kept in
  `localStorage` (`finish-em:list-view`), per device.
- Edit a cell inline. Enter saves, Esc cancels. "Open" on a title opens the task dialog.
- Tick rows to bulk edit: set any editable field, complete, or delete. Every change
  goes on the undo stack (one `batch` record for a bulk change).

## Custom columns

`migrations/0009_list_columns.sql` adds `list_columns` (name, type, options) and
`task_field_values` (one text value per task and column). Types: text, number,
select, checkbox. An empty value deletes the row, so "empty" is one state.

API: `GET/POST /api/list-columns`, `PATCH/DELETE /api/list-columns/{id}`,
`GET /api/list-values`, `PUT /api/list-values` (one column, many tasks).

## Not done

- Column reorder and resize.
- Custom fields do not show in the task dialog, MCP or Raycast yet.
- Bulk built-in edits are one `PATCH` per task, not one request.
