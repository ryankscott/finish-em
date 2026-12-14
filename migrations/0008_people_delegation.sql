-- Tasks delegated to people (see plans/delegate-to-people.md). A person-
-- delegated task reuses delegate_status ('delegated' / 'review') with
-- delegate_person_id set instead of delegate_agent. The task stays Ryan's:
-- only he completes it.
CREATE TABLE people (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT,
  name TEXT NOT NULL COLLATE NOCASE UNIQUE,
  handle TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

ALTER TABLE tasks ADD COLUMN delegate_person_id INTEGER REFERENCES people(id) ON DELETE SET NULL;
ALTER TABLE tasks ADD COLUMN delegated_at TEXT;
-- When to check on the person next. Drives the "Nudge today" list.
ALTER TABLE tasks ADD COLUMN follow_up_at TEXT;

-- Dated log of a delegated task: handed off, nudged, got an update, reported done.
CREATE TABLE task_checkins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT,
  task_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  FOREIGN KEY(task_id) REFERENCES tasks(id) ON DELETE CASCADE
);

CREATE INDEX idx_tasks_delegate_person ON tasks(delegate_person_id);
CREATE INDEX idx_task_checkins_task ON task_checkins(task_id, created_at);
