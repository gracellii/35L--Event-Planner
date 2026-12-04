// Story 4: itinerary
const express = require('express')
const router = express.Router()

const pool = require('../db')
const { requireAuth } = require('../middleware/auth')

// All itinerary routes require login
router.use(requireAuth)

// Check that the logged-in user belongs to this event
async function checkEventMembership(eventId, userId) {
  const result = await pool.query(
    `SELECT 1
     FROM event_members
     WHERE event_id = $1 AND user_id = $2`,
    [eventId, userId]
  )

  return result.rows.length > 0
}

// GET: Retrieve itinerary activities for a specific event
router.get('/:eventId', async (req, res) => {
  try {
    const eventId = Number(req.params.eventId)

    if (!Number.isInteger(eventId) || eventId < 1) {
      return res.status(400).json({ message: 'Invalid event ID.' })
    }

    const isMember = await checkEventMembership(eventId, req.user.id)

    if (!isMember) {
      return res.status(403).json({ message: 'You do not have access to this event.' })
    }

    const result = await pool.query(
      `SELECT * FROM itinerary
       WHERE event_id = $1
       ORDER BY activity_time ASC, id ASC`,
      [eventId]
    )

    res.json(result.rows)
  } catch (error) {
    console.error('Error retrieving itinerary:', error)
    res.status(500).json({ message: 'Failed to retrieve itinerary.' })
  }
})

// POST: Create an itinerary activity for a specific event
router.post('/:eventId', async (req, res) => {
  try {
    const eventId = Number(req.params.eventId)
    const { title, activity_time, description } = req.body

    if (!Number.isInteger(eventId) || eventId < 1) {
      return res.status(400).json({ message: 'Invalid event ID.' })
    }

    const isMember = await checkEventMembership(eventId, req.user.id)

    if (!isMember) {
      return res.status(403).json({ message: 'You do not have access to this event.' })
    }

    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ message: 'Activity title is required.' })
    }

    if (
      typeof activity_time !== 'string' ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(activity_time)
    ) {
      return res.status(400).json({ message: 'A valid activity time is required.' })
    }

    if (
      description !== undefined &&
      description !== null &&
      typeof description !== 'string'
    ) {
      return res.status(400).json({ message: 'Description must be text.' })
    }

    const result = await pool.query(
      `INSERT INTO itinerary
       (event_id, title, activity_time, description)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [eventId, title.trim(), activity_time, description?.trim() || '']
    )

    res.status(201).json(result.rows[0])
  } catch (error) {
    console.error('Error adding itinerary activity:', error)
    res.status(500).json({ message: 'Failed to add itinerary activity.' })
  }
})

// PUT: Update an activity belonging to a specific event
router.put('/:eventId/:id', async (req, res) => {
  try {
    const eventId = Number(req.params.eventId)
    const activityId = Number(req.params.id)
    const { title, activity_time, description } = req.body || {}

    if (!Number.isInteger(eventId) || eventId < 1) {
      return res.status(400).json({ message: 'Invalid event ID.' })
    }

    if (!Number.isInteger(activityId) || activityId < 1) {
      return res.status(400).json({ message: 'Invalid activity ID.' })
    }

    const isMember = await checkEventMembership(eventId, req.user.id)

    if (!isMember) {
      return res.status(403).json({ message: 'You do not have access to this event.' })
    }

    const updates = []
    const values = []

    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ message: 'Activity title is required.' })
      }

      values.push(title.trim())
      updates.push(`title = $${values.length}`)
    }

    if (activity_time !== undefined) {
      if (
        typeof activity_time !== 'string' ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(activity_time)
      ) {
        return res.status(400).json({ message: 'A valid activity time is required.' })
      }

      values.push(activity_time)
      updates.push(`activity_time = $${values.length}`)
    }

    if (description !== undefined) {
      if (typeof description !== 'string') {
        return res.status(400).json({ message: 'Description must be text.' })
      }

      values.push(description.trim())
      updates.push(`description = $${values.length}`)
    }

    if (updates.length === 0) {
      return res.status(400).json({ message: 'No valid fields provided to update.' })
    }

    values.push(activityId, eventId)

    const result = await pool.query(
      `UPDATE itinerary
       SET ${updates.join(', ')}
       WHERE id = $${values.length - 1}
       AND event_id = $${values.length}
       RETURNING *`,
      values
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Itinerary activity not found.' })
    }

    res.json(result.rows[0])
  } catch (error) {
    console.error('Error updating itinerary:', error)
    res.status(500).json({ message: 'Failed to update itinerary activity.' })
  }
})

// DELETE: Remove an activity from a specific event
router.delete('/:eventId/:id', async (req, res) => {
  try {
    const eventId = Number(req.params.eventId)
    const activityId = Number(req.params.id)

    if (!Number.isInteger(eventId) || eventId < 1) {
      return res.status(400).json({ message: 'Invalid event ID.' })
    }

    if (!Number.isInteger(activityId) || activityId < 1) {
      return res.status(400).json({ message: 'Invalid activity ID.' })
    }

    const isMember = await checkEventMembership(eventId, req.user.id)

    if (!isMember) {
      return res.status(403).json({ message: 'You do not have access to this event.' })
    }

    const result = await pool.query(
      `DELETE FROM itinerary
       WHERE id = $1 AND event_id = $2
       RETURNING *`,
      [activityId, eventId]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Itinerary activity not found.' })
    }

    res.json({
      message: 'Activity deleted successfully.',
      activity: result.rows[0]
    })
  } catch (error) {
    console.error('Error deleting itinerary activity:', error)
    res.status(500).json({ message: 'Failed to delete itinerary activity.' })
  }
})

module.exports = router
