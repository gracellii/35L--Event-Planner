-- Create event-specific planning checklist tasks
CREATE TABLE IF NOT EXISTS planning_tasks (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL
    REFERENCES events(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create event-specific budget split participants
CREATE TABLE IF NOT EXISTS budget_participants (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL
    REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  included BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Improve lookups for tasks and participants by event
CREATE INDEX IF NOT EXISTS idx_planning_tasks_event_id
  ON planning_tasks(event_id);

CREATE INDEX IF NOT EXISTS idx_budget_participants_event_id
  ON budget_participants(event_id);
