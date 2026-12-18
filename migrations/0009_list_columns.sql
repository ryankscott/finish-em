-- Custom columns for the List view (see plans/list-view.md). Built-in task
-- fields stay on `tasks`; these are user-defined extras, one value per
-- (task, column), stored as text and interpreted by the column type.
CREATE TABLE list_columns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'text',
  -- JSON array of option labels, used by type 'select'.
  options TEXT NOT NULL DEFAULT '[]',
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE task_field_values (
  task_id INTEGER NOT NULL,
  column_id INTEGER NOT NULL,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (task_id, column_id),
  FOREIGN KEY(task_id) REFERENCES tasks(id) ON DELETE CASCADE,
  FOREIGN KEY(column_id) REFERENCES list_columns(id) ON DELETE CASCADE
);

CREATE INDEX idx_task_field_values_column ON task_field_values(column_id);
