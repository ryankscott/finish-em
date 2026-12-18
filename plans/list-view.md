# List view

A spreadsheet-style view of every task at `/list` (sidebar: More views > List).

## What it does

- Sort by any column (click the header again to reverse). Empty cells sort last.
- Filter across visible columns, group by project, priority or status, show done tasks.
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
