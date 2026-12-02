
const express = require('express')
const router = express.Router()

const pool = require('../db')
const { requireAuth } = require('../middleware/auth')

// All budget routes require login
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

// Validate event IDs
function validEventId(value) {
  const eventId = Number(value)
  return Number.isInteger(eventId) && eventId > 0
}

// GET: Retrieve the budget and participants for an event
router.get('/:eventId', async (req, res) => {
  try {
    const eventId = Number(req.params.eventId)

    if (!validEventId(eventId)) {
      return res.status(400).json({ message: 'Invalid event ID.' })
    }

    const isMember = await checkEventMembership(eventId, req.user.id)

    if (!isMember) {
      return res.status(403).json({
        message: 'You do not have access to this event.'
      })
    }

    const budgetResult = await pool.query(
      `SELECT total_amount
       FROM event_budgets
       WHERE event_id = $1`,
      [eventId]
    )

    const participantsResult = await pool.query(
      `SELECT *
       FROM budget_participants
       WHERE event_id = $1
       ORDER BY id ASC`,
      [eventId]
    )

    res.json({
      totalAmount: budgetResult.rows.length > 0
        ? Number(budgetResult.rows[0].total_amount)
        : 0,
      participants: participantsResult.rows
    })
  } catch (error) {
    console.error('Error retrieving budget:', error)
    res.status(500).json({
      message: 'Failed to retrieve budget.'
    })
  }
})

// PUT: Save or update the total budget for an event
router.put('/:eventId', async (req, res) => {
  try {
    const eventId = Number(req.params.eventId)
    const { totalAmount } = req.body || {}

    if (!validEventId(eventId)) {
      return res.status(400).json({ message: 'Invalid event ID.' })
    }

    if (
      totalAmount === '' ||
      totalAmount === null ||
      totalAmount === undefined ||
      typeof totalAmount === 'boolean' ||
      !Number.isFinite(Number(totalAmount)) ||
      Number(totalAmount) < 0
    ) {
      return res.status(400).json({
        message: 'Budget must be a valid, non-negative number.'
      })
    }

    const isMember = await checkEventMembership(eventId, req.user.id)

    if (!isMember) {
      return res.status(403).json({
        message: 'You do not have access to this event.'
      })
    }

    const amount = Number(totalAmount)

    const result = await pool.query(
      `INSERT INTO event_budgets (event_id, total_amount)
       VALUES ($1, $2)
       ON CONFLICT (event_id)
       DO UPDATE SET
         total_amount = EXCLUDED.total_amount,
         updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [eventId, amount]
    )

    res.json({
      message: 'Budget saved successfully.',
      totalAmount: Number(result.rows[0].total_amount)
    })
  } catch (error) {
    console.error('Error saving budget:', error)
    res.status(500).json({
      message: 'Failed to save budget.'
    })
  }
})

// POST: Add a participant to an event's budget split
router.post('/:eventId/participants', async (req, res) => {
  try {
    const eventId = Number(req.params.eventId)
    const { name } = req.body || {}

    if (!validEventId(eventId)) {
      return res.status(400).json({ message: 'Invalid event ID.' })
    }

    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        message: 'Participant name is required.'
      })
    }

    const isMember = await checkEventMembership(eventId, req.user.id)

    if (!isMember) {
      return res.status(403).json({
        message: 'You do not have access to this event.'
      })
    }

    const result = await pool.query(
      `INSERT INTO budget_participants (event_id, name)
       VALUES ($1, $2)
       RETURNING *`,
      [eventId, name.trim()]
    )

    res.status(201).json(result.rows[0])
  } catch (error) {
    console.error('Error adding budget participant:', error)
    res.status(500).json({
      message: 'Failed to add participant.'
    })
  }
})

// PUT: Include or exclude a participant from the split
router.put('/:eventId/participants/:id', async (req, res) => {
  try {
    const eventId = Number(req.params.eventId)
    const participantId = Number(req.params.id)
    const { included } = req.body || {}

    if (!validEventId(eventId)) {
      return res.status(400).json({ message: 'Invalid event ID.' })
    }

    if (!Number.isInteger(participantId) || participantId < 1) {
      return res.status(400).json({
        message: 'Invalid participant ID.'
      })
    }

    if (typeof included !== 'boolean') {
      return res.status(400).json({
        message: 'Included must be true or false.'
      })
    }

    const isMember = await checkEventMembership(eventId, req.user.id)

    if (!isMember) {
      return res.status(403).json({
        message: 'You do not have access to this event.'
      })
    }

    const result = await pool.query(
      `UPDATE budget_participants
       SET included = $1
       WHERE id = $2 AND event_id = $3
       RETURNING *`,
      [included, participantId, eventId]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Participant not found.'
      })
    }

    res.json(result.rows[0])
  } catch (error) {
    console.error('Error updating budget participant:', error)
    res.status(500).json({
      message: 'Failed to update participant.'
    })
  }
})

// DELETE: Remove a participant from an event's budget split
router.delete('/:eventId/participants/:id', async (req, res) => {
  try {
    const eventId = Number(req.params.eventId)
    const participantId = Number(req.params.id)

    if (!validEventId(eventId)) {
      return res.status(400).json({ message: 'Invalid event ID.' })
    }

    if (!Number.isInteger(participantId) || participantId < 1) {
      return res.status(400).json({
        message: 'Invalid participant ID.'
      })
    }

    const isMember = await checkEventMembership(eventId, req.user.id)

    if (!isMember) {
      return res.status(403).json({
        message: 'You do not have access to this event.'
      })
    }

    const result = await pool.query(
      `DELETE FROM budget_participants
       WHERE id = $1 AND event_id = $2
       RETURNING *`,
      [participantId, eventId]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Participant not found.'
      })
    }

    res.json({
      message: 'Participant deleted successfully.',
      participant: result.rows[0]
    })
  } catch (error) {
    console.error('Error deleting budget participant:', error)
    res.status(500).json({
      message: 'Failed to delete participant.'
    })
  }
})

// GET: Retrieve expenses for an event
router.get('/:eventId/expenses', async (req, res) => {
  try {
    const eventId = Number(req.params.eventId)

    if (!validEventId(eventId)) {
      return res.status(400).json({ message: 'Invalid event ID.' })
    }

    const isMember = await checkEventMembership(eventId, req.user.id)

    if (!isMember) {
      return res.status(403).json({
        message: 'You do not have access to this event.'
      })
    }

    const expensesResult = await pool.query(
      `SELECT *
       FROM event_expenses
       WHERE event_id = $1
       ORDER BY id DESC`,
      [eventId]
    )

    const totalResult = await pool.query(
      `SELECT COALESCE(SUM(amount), 0) AS total
       FROM event_expenses
       WHERE event_id = $1`,
      [eventId]
    )

    res.json({
      expenses: expensesResult.rows,
      expenseTotal: Number(totalResult.rows[0].total)
    })
  } catch (error) {
    console.error('Error retrieving expenses:', error)
    res.status(500).json({
      message: 'Failed to retrieve expenses.'
    })
  }
})

// POST: Add an expense
router.post('/:eventId/expenses', async (req, res) => {
  try {
    const eventId = Number(req.params.eventId)
    const { name, amount } = req.body || {}

    if (!validEventId(eventId)) {
      return res.status(400).json({ message: 'Invalid event ID.' })
    }

    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        message: 'Expense name is required.'
      })
    }

    if (
      amount === '' ||
      amount === null ||
      amount === undefined ||
      typeof amount === 'boolean' ||
      !Number.isFinite(Number(amount)) ||
      Number(amount) < 0
    ) {
      return res.status(400).json({
        message: 'Expense amount must be a valid, non-negative number.'
      })
    }

    const isMember = await checkEventMembership(eventId, req.user.id)

    if (!isMember) {
      return res.status(403).json({
        message: 'You do not have access to this event.'
      })
    }

    const result = await pool.query(
      `INSERT INTO event_expenses (event_id, name, amount)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [eventId, name.trim(), Number(amount)]
    )

    res.status(201).json(result.rows[0])
  } catch (error) {
    console.error('Error adding expense:', error)
    res.status(500).json({
      message: 'Failed to add expense.'
    })
  }
})

// PUT: Update an expense's name, amount, and paid status
router.put('/:eventId/expenses/:id', async (req, res) => {
  try {
    const eventId = Number(req.params.eventId)
    const expenseId = Number(req.params.id)
    const { name, amount, isPaid } = req.body || {}

    if (!validEventId(eventId)) {
      return res.status(400).json({ message: 'Invalid event ID.' })
    }

    if (!Number.isInteger(expenseId) || expenseId < 1) {
      return res.status(400).json({ message: 'Invalid expense ID.' })
    }

    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        message: 'Expense name is required.'
      })
    }

    if (
      amount === '' ||
      amount === null ||
      amount === undefined ||
      typeof amount === 'boolean' ||
      !Number.isFinite(Number(amount)) ||
      Number(amount) < 0
    ) {
      return res.status(400).json({
        message: 'Expense amount must be a valid, non-negative number.'
      })
    }

    if (typeof isPaid !== 'boolean') {
      return res.status(400).json({
        message: 'Paid status must be true or false.'
      })
    }

    const isMember = await checkEventMembership(eventId, req.user.id)

    if (!isMember) {
      return res.status(403).json({
        message: 'You do not have access to this event.'
      })
    }

    const result = await pool.query(
      `UPDATE event_expenses
       SET name = $1,
           amount = $2,
           is_paid = $3,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4 AND event_id = $5
       RETURNING *`,
      [name.trim(), Number(amount), isPaid, expenseId, eventId]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Expense not found.'
      })
    }

    res.json(result.rows[0])
  } catch (error) {
    console.error('Error updating expense:', error)
    res.status(500).json({
      message: 'Failed to update expense.'
    })
  }
})

// DELETE: Remove an expense
router.delete('/:eventId/expenses/:id', async (req, res) => {
  try {
    const eventId = Number(req.params.eventId)
    const expenseId = Number(req.params.id)

    if (!validEventId(eventId)) {
      return res.status(400).json({ message: 'Invalid event ID.' })
    }

    if (!Number.isInteger(expenseId) || expenseId < 1) {
      return res.status(400).json({ message: 'Invalid expense ID.' })
    }

    const isMember = await checkEventMembership(eventId, req.user.id)

    if (!isMember) {
      return res.status(403).json({
        message: 'You do not have access to this event.'
      })
    }

    const result = await pool.query(
      `DELETE FROM event_expenses
       WHERE id = $1 AND event_id = $2
       RETURNING *`,
      [expenseId, eventId]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Expense not found.'
      })
    }

    res.json({
      message: 'Expense deleted successfully.',
      expense: result.rows[0]
    })
  } catch (error) {
    console.error('Error deleting expense:', error)
    res.status(500).json({
      message: 'Failed to delete expense.'
    })
  }
})

module.exports = router
