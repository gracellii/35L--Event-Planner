// Story 8: attendee RSVP
// [GenAI Use] Prompt: "Role: full-stack developer using Node.js, Express and PostgreSQL. Context: our event planner has events (with an rsvp_token), event_members with roles, and an rsvps table (event_id, user_id, status). Task: write the Express routes for User Story 8: a logged-in attendee opens a share link and sets or changes Attending, Maybe or Declined; the host and co-host see the counts and attendee names grouped by status."
// [GenAI Use] LLM Response Start
const express = require('express')
const router = express.Router()
const pool = require('../db')
const { requireAuth } = require('../middleware/auth')

const STATUSES = ['attending', 'maybe', 'declined']
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// { attending: 2, maybe: 1, declined: 0 }
async function countsFor(eventId) {
  const result = await pool.query(
    'SELECT status, COUNT(*)::int AS n FROM rsvps WHERE event_id = $1 GROUP BY status',
    [eventId]
  )
  const counts = { attending: 0, maybe: 0, declined: 0 }
  for (const row of result.rows) counts[row.status] = row.n
  return counts
}

// The event behind a share link, or null if the link is wrong
async function eventForToken(token) {
  if (!UUID.test(token)) return null
  const result = await pool.query(
    `SELECT id, name, description, location,
            to_char(event_date, 'YYYY-MM-DD') AS date,
            to_char(start_time, 'HH24:MI') AS "startTime",
            to_char(end_time, 'HH24:MI') AS "endTime"
     FROM events WHERE rsvp_token = $1`,
    [token]
  )
  return result.rows[0] || null
}

// GET: the event behind a share link, my RSVP, and the counts
router.get('/rsvp/:token', requireAuth, async (req, res) => {
  try {
    const event = await eventForToken(req.params.token)
    if (!event) return res.status(404).json({ message: 'This RSVP link is not valid.' })
    const mine = await pool.query(
      'SELECT status FROM rsvps WHERE event_id = $1 AND user_id = $2',
      [event.id, req.user.id]
    )
    res.json({ event, status: mine.rows[0]?.status || null, counts: await countsFor(event.id) })
  } catch (error) {
    console.error('Error loading RSVP:', error)
    res.status(500).json({ message: 'Failed to load the RSVP.' })
  }
})

// PUT: set or change my RSVP. One row per person per event, so changing
// it replaces the old answer instead of adding a second one
router.put('/rsvp/:token', requireAuth, async (req, res) => {
  const status = req.body?.status
  if (!STATUSES.includes(status)) {
    return res.status(400).json({ message: 'Choose Attending, Maybe or Declined.' })
  }
  try {
    const event = await eventForToken(req.params.token)
    if (!event) return res.status(404).json({ message: 'This RSVP link is not valid.' })
    await pool.query(
      `INSERT INTO rsvps (event_id, user_id, status) VALUES ($1, $2, $3)
       ON CONFLICT (event_id, user_id)
       DO UPDATE SET status = EXCLUDED.status, updated_at = CURRENT_TIMESTAMP`,
      [event.id, req.user.id, status]
    )
    res.json({ status, counts: await countsFor(event.id) })
  } catch (error) {
    console.error('Error saving RSVP:', error)
    res.status(500).json({ message: 'Failed to save your RSVP.' })
  }
})

// GET: the roster, for the host and co-host only
router.get('/events/:id/rsvps', requireAuth, async (req, res) => {
  const eventId = Number(req.params.id)
  if (!Number.isInteger(eventId)) return res.status(404).json({ message: 'Event not found.' })
  try {
    const member = await pool.query(
      `SELECT m.role, e.rsvp_token AS token
       FROM event_members m JOIN events e ON e.id = m.event_id
       WHERE m.event_id = $1 AND m.user_id = $2`,
      [eventId, req.user.id]
    )
    if (member.rows.length === 0) return res.status(404).json({ message: 'Event not found.' })
    const { role, token } = member.rows[0]
    if (role !== 'host' && role !== 'co-host') {
      return res.status(403).json({ message: 'Only the host and co-host can see RSVPs.' })
    }
    const result = await pool.query(
      `SELECT r.status, u.name, u.email
       FROM rsvps r JOIN users u ON u.id = r.user_id
       WHERE r.event_id = $1 ORDER BY r.updated_at`,
      [eventId]
    )
    const roster = { attending: [], maybe: [], declined: [] }
    for (const row of result.rows) roster[row.status].push({ name: row.name, email: row.email })
    res.json({ token, counts: await countsFor(eventId), roster })
  } catch (error) {
    console.error('Error loading RSVPs:', error)
    res.status(500).json({ message: 'Failed to load RSVPs.' })
  }
})

module.exports = router
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: I tested all three routes through the app with two accounts. 
// The guest's RSVP saved and changed correctly, the counts updated, and only the host 
// could see the roster. I also checked the route paths matched the client's api.js functions.