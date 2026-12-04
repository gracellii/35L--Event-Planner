// Story 5: event planning checklist
const express = require('express')
const router = express.Router()

const pool = require('../db')
const { requireAuth } = require('../middleware/auth')

// All planning task routes require login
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

// GET: Retrieve all planning tasks for a specific event
router.get('/:eventId', async (req, res) => {
  try {
    const eventId = Number(req.params.eventId)

    if (!Number.isInteger(eventId) || eventId < 1) {
      return res.status(400).json({
        message: 'Invalid event ID.'
      })
    }

    const isMember = await checkEventMembership(eventId, req.user.id)

    if (!isMember) {
      return res.status(403).json({
        message: 'You do not have access to this event.'
      })
    }

    const result = await pool.query(
      `SELECT * FROM planning_tasks
       WHERE event_id = $1
       ORDER BY created_at ASC, id ASC`,
      [eventId]
    )

    res.json(result.rows)
  } catch (error) {
    console.error('Error retrieving planning tasks:', error)
    res.status(500).json({
      message: 'Failed to retrieve planning tasks.'
    })
  }
})

// POST: Create a new planning task for a specific event
router.post('/:eventId', async (req, res) => {
  try {
    const eventId = Number(req.params.eventId)
    const { title } = req.body || {}

    if (!Number.isInteger(eventId) || eventId < 1) {
      return res.status(400).json({
        message: 'Invalid event ID.'
      })
    }

    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({
        message: 'Task title is required.'
      })
    }

    const isMember = await checkEventMembership(eventId, req.user.id)

    if (!isMember) {
      return res.status(403).json({
        message: 'You do not have access to this event.'
      })
    }

    const result = await pool.query(
      `INSERT INTO planning_tasks (event_id, title)
       VALUES ($1, $2)
       RETURNING *`,
      [eventId, title.trim()]
    )

    res.status(201).json(result.rows[0])
  } catch (error) {
    console.error('Error adding planning task:', error)
    res.status(500).json({
      message: 'Failed to add planning task.'
    })
  }
})

// PUT: Update a planning task's title or completion status
router.put('/:eventId/:id', async (req, res) => {
  try {
    const eventId = Number(req.params.eventId)
    const taskId = Number(req.params.id)
    const { title, completed } = req.body || {}

    if (!Number.isInteger(eventId) || eventId < 1) {
      return res.status(400).json({
        message: 'Invalid event ID.'
      })
    }

    if (!Number.isInteger(taskId) || taskId < 1) {
      return res.status(400).json({
        message: 'Invalid task ID.'
      })
    }

    const isMember = await checkEventMembership(eventId, req.user.id)

    if (!isMember) {
      return res.status(403).json({
        message: 'You do not have access to this event.'
      })
    }

    const updates = []
    const values = []

    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({
          message: 'Task title is required.'
        })
      }

      values.push(title.trim())
      updates.push(`title = $${values.length}`)
    }

    if (completed !== undefined) {
      if (typeof completed !== 'boolean') {
        return res.status(400).json({
          message: 'Completed must be true or false.'
        })
      }

      values.push(completed)
      updates.push(`completed = $${values.length}`)
    }

    if (updates.length === 0) {
      return res.status(400).json({
        message: 'No valid fields provided to update.'
      })
    }

    values.push(taskId, eventId)

    const result = await pool.query(
      `UPDATE planning_tasks
       SET ${updates.join(', ')}
       WHERE id = $${values.length - 1}
       AND event_id = $${values.length}
       RETURNING *`,
      values
    )

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Planning task not found.'
      })
    }

    res.json(result.rows[0])
  } catch (error) {
    console.error('Error updating planning task:', error)
    res.status(500).json({
      message: 'Failed to update planning task.'
    })
  }
})

// DELETE: Remove a planning task from a specific event
router.delete('/:eventId/:id', async (req, res) => {
  try {
    const eventId = Number(req.params.eventId)
    const taskId = Number(req.params.id)

    if (!Number.isInteger(eventId) || eventId < 1) {
      return res.status(400).json({
        message: 'Invalid event ID.'
      })
    }

    if (!Number.isInteger(taskId) || taskId < 1) {
      return res.status(400).json({
        message: 'Invalid task ID.'
      })
    }

    const isMember = await checkEventMembership(eventId, req.user.id)

    if (!isMember) {
      return res.status(403).json({
        message: 'You do not have access to this event.'
      })
    }

    const result = await pool.query(
      `DELETE FROM planning_tasks
       WHERE id = $1 AND event_id = $2
       RETURNING *`,
      [taskId, eventId]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Planning task not found.'
      })
    }

    res.json({
      message: 'Planning task deleted successfully.',
      task: result.rows[0]
    })
  } catch (error) {
    console.error('Error deleting planning task:', error)
    res.status(500).json({
      message: 'Failed to delete planning task.'
    })
  }
})

module.exports = router
