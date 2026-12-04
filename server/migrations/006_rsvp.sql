-- Story 8: rsvp list
ALTER TABLE events
    ADD COLUMN IF NOT EXISTS rsvp_token UUID NOT NULL UNIQUE DEFAULT gen_random_uuid();

CREATE TABLE IF NOT EXISTS rsvps (
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(10) NOT NULL CHECK (status IN('attending', 'maybe','declined')),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (event_id, user_id)
);