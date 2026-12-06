// budget tracker page
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import './Budget.css'

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(amount)
}

function toCents(amount) {
  return Math.round(Number(amount || 0) * 100)
}

function Budget() {
  const { id: eventId } = useParams()
  const budgetUrl = `/api/budget/${eventId}`

  const [totalAmount, setTotalAmount] = useState(0)
  const [budgetInput, setBudgetInput] = useState('')
  const [isBudgetEditorOpen, setIsBudgetEditorOpen] = useState(false)

  const [participants, setParticipants] = useState([])
  const [newParticipant, setNewParticipant] = useState('')

  const [expenses, setExpenses] = useState([])
  const [expenseName, setExpenseName] = useState('')
  const [expenseAmount, setExpenseAmount] = useState('')

  const [editingExpenseId, setEditingExpenseId] = useState(null)
  const [editExpenseName, setEditExpenseName] = useState('')
  const [editExpenseAmount, setEditExpenseAmount] = useState('')

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Load budget, participants, and expenses
  useEffect(() => {
    async function loadBudget() {
      try {
        const response = await fetch(budgetUrl, {
          credentials: 'include'
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Failed to load budget.')
        }

        setTotalAmount(Number(data.totalAmount) || 0)
        setBudgetInput(String(data.totalAmount ?? 0))
        setParticipants(data.participants || [])

        const expenseResponse = await fetch(`${budgetUrl}/expenses`, {
          credentials: 'include'
        })

        const expenseData = await expenseResponse.json()

        if (!expenseResponse.ok) {
          throw new Error(
            expenseData.message || 'Failed to load expenses.'
          )
        }

        setExpenses(expenseData.expenses || [])
        setError('')
      } catch (error) {
        console.error('Error loading budget:', error)
        setError('Could not load the budget. Please try again.')
      }
    }

    loadBudget()
  }, [budgetUrl])

  // Save total event budget
  async function saveBudget(event) {
    event.preventDefault()

    const amount = Number(budgetInput)

    if (
      budgetInput.trim() === '' ||
      !Number.isFinite(amount) ||
      amount < 0
    ) {
      setError('Please enter a valid, non-negative budget amount.')
      setSuccess('')
      return
    }

    try {
      const response = await fetch(budgetUrl, {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ totalAmount: amount })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to save budget.')
      }

      setTotalAmount(Number(data.totalAmount))
      setBudgetInput(String(data.totalAmount))
      setIsBudgetEditorOpen(false)
      setError('')
      setSuccess('Budget saved successfully!')
    } catch (error) {
      console.error('Error saving budget:', error)
      setError(error.message)
      setSuccess('')
    }
  }

  // Add participant
  async function addParticipant(event) {
    event.preventDefault()

    if (!newParticipant.trim()) {
      setError('Please enter a participant name.')
      setSuccess('')
      return
    }

    try {
      const response = await fetch(`${budgetUrl}/participants`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name: newParticipant.trim() })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to add participant.')
      }

      setParticipants(previous => [...previous, data])
      setNewParticipant('')
      setError('')
      setSuccess('')
    } catch (error) {
      console.error('Error adding participant:', error)
      setError(error.message)
      setSuccess('')
    }
  }

  // Delete participant
  async function deleteParticipant(id) {
    try {
      const response = await fetch(
        `${budgetUrl}/participants/${id}`,
        {
          method: 'DELETE',
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete participant.')
      }

      setParticipants(previous =>
        previous.filter(person => person.id !== id)
      )

      setError('')
      setSuccess('')
    } catch (error) {
      console.error('Error deleting participant:', error)
      setError(error.message)
      setSuccess('')
    }
  }

  // Add expense
  async function addExpense(event) {
    event.preventDefault()

    const amount = Number(expenseAmount)

    if (
      !expenseName.trim() ||
      expenseAmount.trim() === '' ||
      !Number.isFinite(amount) ||
      amount < 0
    ) {
      setError('Enter an expense name and a valid amount.')
      setSuccess('')
      return
    }

    try {
      const response = await fetch(`${budgetUrl}/expenses`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: expenseName.trim(),
          amount
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to add expense.')
      }

      setExpenses(previous => [data, ...previous])
      setExpenseName('')
      setExpenseAmount('')
      setError('')
      setSuccess('Expense added successfully!')
    } catch (error) {
      console.error('Error adding expense:', error)
      setError(error.message)
      setSuccess('')
    }
  }

  // Start editing expense
  function startEditing(expense) {
    setEditingExpenseId(expense.id)
    setEditExpenseName(expense.name)
    setEditExpenseAmount(String(expense.amount))
    setError('')
    setSuccess('')
  }

  // Cancel editing expense
  function cancelEditing() {
    setEditingExpenseId(null)
    setEditExpenseName('')
    setEditExpenseAmount('')
  }

  // Save edited expense
  async function saveExpenseEdit(event, expense) {
    event.preventDefault()

    const amount = Number(editExpenseAmount)

    if (
      !editExpenseName.trim() ||
      editExpenseAmount.trim() === '' ||
      !Number.isFinite(amount) ||
      amount < 0
    ) {
      setError('Enter an expense name and a valid amount.')
      setSuccess('')
      return
    }

    try {
      const response = await fetch(
        `${budgetUrl}/expenses/${expense.id}`,
        {
          method: 'PUT',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: editExpenseName.trim(),
            amount,
            isPaid: expense.is_paid
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update expense.')
      }

      setExpenses(previous =>
        previous.map(item =>
          item.id === expense.id ? data : item
        )
      )

      cancelEditing()
      setError('')
      setSuccess('Expense updated successfully!')
    } catch (error) {
      console.error('Error updating expense:', error)
      setError(error.message)
      setSuccess('')
    }
  }

  // Toggle expense paid status
  // [GenAI Use] Prompt: "Role: You are an experienced React developer. Context: In the budget tracker, users can add expenses and mark them as paid or unpaid.
  // Task: Help me write an asynchronous function that toggles an expense's paid status by sending a PUT request to the backend. The function should include the expense ID in the URL, send the updated expense information in the request body, update the React expenses state with the returned data, and handle errors.
  // Criteria: Use setExpenses(). Keep the code clear."
  // [GenAI Use] LLM Response Start
  async function toggleExpensePaid(expense) {
    try {
      const response = await fetch(
        `${budgetUrl}/expenses/${expense.id}`,
        {
          method: 'PUT',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: expense.name,
            amount: Number(expense.amount),
            isPaid: !expense.is_paid
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update payment status.')
      }

      setExpenses(previous =>
        previous.map(item =>
          item.id === expense.id ? data : item
        )
      )

      setError('')
      setSuccess('')
    } catch (error) {
      console.error('Error updating payment status:', error)
      setError(error.message)
      setSuccess('')
    }
  }

  // [GenAI Use] LLM Response End
  // [GenAI Use] Reflection: I reviewed the code and updated the variable names to make it consistent with the variable names used in our project. The code does exactly what I asked.

  // Delete expense
  async function deleteExpense(id) {
    try {
      const response = await fetch(
        `${budgetUrl}/expenses/${id}`,
        {
          method: 'DELETE',
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete expense.')
      }

      setExpenses(previous =>
        previous.filter(expense => expense.id !== id)
      )

      setError('')
      setSuccess('Expense deleted.')
    } catch (error) {
      console.error('Error deleting expense:', error)
      setError(error.message)
      setSuccess('')
    }
  }

  // Calculate expense totals
  const totalExpenseCents = expenses.reduce(
    (sum, expense) => sum + toCents(expense.amount),
    0
  )

  const paidExpenseCents = expenses
    .filter(expense => expense.is_paid)
    .reduce((sum, expense) => sum + toCents(expense.amount), 0)

  const unpaidExpenseCents = totalExpenseCents - paidExpenseCents

  const expenseTotal = totalExpenseCents / 100
  const paidTotal = paidExpenseCents / 100
  const unpaidTotal = unpaidExpenseCents / 100

  const remainingBudget = totalAmount - expenseTotal

  // Calculate budget usage
  const budgetUsedPercent = toCents(totalAmount) > 0
    ? (totalExpenseCents / toCents(totalAmount)) * 100
    : 0

  const progressWidth = Math.min(
    Math.max(budgetUsedPercent, 0),
    100
  )

  // Calculate cost split
  const participantCount = participants.length

  const plannedPerPerson = participantCount > 0
    ? totalAmount / participantCount
    : 0

  const actualPerPerson = participantCount > 0
    ? expenseTotal / participantCount
    : 0

  return (
    <div className="budget-page">
      <div className="budget-header">
        <h1>Budget Tracker</h1>
      </div>

      {error && (
        <p className="budget-message error-message" role="alert">
          {error}
        </p>
      )}

      {success && (
        <p className="budget-message success-message" role="status">
          {success}
        </p>
      )}

      {/* Budget overview */}
      <section className="budget-card">
        <h2>Budget Overview</h2>

        <div className="expense-summary">
          <div className="overview-budget-item">
            <span>Total Budget</span>
            <strong>{formatCurrency(totalAmount)}</strong>

            <button
              type="button"
              className="budget-edit-button"
              onClick={() => {
                setIsBudgetEditorOpen(previous => !previous)
                setBudgetInput(String(totalAmount))
                setError('')
                setSuccess('')
              }}
              aria-expanded={isBudgetEditorOpen}
            >
              {isBudgetEditorOpen ? 'Cancel' : 'Edit'}
            </button>

            {isBudgetEditorOpen && (
              <form onSubmit={saveBudget} className="budget-form">
                <label htmlFor="budget-amount">
                  New budget amount ($)
                </label>

                <div className="budget-input-row">
                  <input
                    id="budget-amount"
                    type="number"
                    min="0"
                    step="0.01"
                    value={budgetInput}
                    onChange={event => setBudgetInput(event.target.value)}
                    placeholder="Enter budget amount"
                  />

                  <button type="submit" className="budget-button">
                    Save
                  </button>
                </div>
              </form>
            )}
          </div>

          <div>
            <span>Total Spent</span>
            <strong>{formatCurrency(expenseTotal)}</strong>
          </div>

          <div>
            <span>
              {remainingBudget < 0 ? 'Over Budget' : 'Remaining'}
            </span>
            <strong className={remainingBudget < 0 ? 'over-budget' : ''}>
              {formatCurrency(Math.abs(remainingBudget))}
              {remainingBudget < 0 ? ' over' : ''}
            </strong>
          </div>
        </div>

        <div className="budget-progress-label">
          <span>Budget Used</span>
          <strong>{budgetUsedPercent.toFixed(1)}%</strong>
        </div>

        <div
          className="budget-progress-track"
          role="progressbar"
          aria-label="Budget used"
          aria-valuenow={Math.round(budgetUsedPercent)}
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div
            className="budget-progress-fill"
            style={{ width: `${progressWidth}%` }}
          />
        </div>
      </section>

      {/* Expense tracker */}
      <section className="budget-card">
        <h2>Expenses</h2>

        <div className="expense-summary">
          <div>
            <span>Paid</span>
            <strong>{formatCurrency(paidTotal)}</strong>
          </div>

          <div>
            <span>Unpaid</span>
            <strong>{formatCurrency(unpaidTotal)}</strong>
          </div>

          <div>
            <span>Total Expenses</span>
            <strong>{formatCurrency(expenseTotal)}</strong>
          </div>
        </div>

        <form onSubmit={addExpense} className="expense-form">
          <input
            type="text"
            value={expenseName}
            onChange={event => setExpenseName(event.target.value)}
            placeholder="Expense name (e.g. Decorations)"
            aria-label="Expense name"
          />

          <input
            type="number"
            min="0"
            step="0.01"
            value={expenseAmount}
            onChange={event => setExpenseAmount(event.target.value)}
            placeholder="Amount ($)"
            aria-label="Expense amount"
          />

          <button type="submit" className="budget-button">
            Add Expense
          </button>
        </form>

        <div className="expense-list">
          {expenses.length === 0 ? (
            <p className="empty-budget">
              No expenses added yet.
            </p>
          ) : (
            expenses.map(expense => (
              <div className="expense-row" key={expense.id}>
                {editingExpenseId === expense.id ? (
                  <form
                    className="expense-edit-form"
                    onSubmit={event => saveExpenseEdit(event, expense)}
                  >
                    <input
                      type="text"
                      value={editExpenseName}
                      onChange={event =>
                        setEditExpenseName(event.target.value)
                      }
                      aria-label="Edit expense name"
                    />

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={editExpenseAmount}
                      onChange={event =>
                        setEditExpenseAmount(event.target.value)
                      }
                      aria-label="Edit expense amount"
                    />

                    <div className="expense-actions">
                      <button type="submit" className="budget-button">
                        Save
                      </button>

                      <button
                        type="button"
                        className="remove-participant-button"
                        onClick={cancelEditing}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="expense-details">
                      <strong>{expense.name}</strong>
                      <span>
                        {formatCurrency(Number(expense.amount))}
                      </span>
                    </div>

                    <div className="expense-actions">
                      <label className="expense-paid-label">
                        <input
                          type="checkbox"
                          checked={Boolean(expense.is_paid)}
                          onChange={() => toggleExpensePaid(expense)}
                        />
                        Paid
                      </label>

                      <button
                        type="button"
                        className="remove-participant-button"
                        onClick={() => startEditing(expense)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className="remove-participant-button"
                        onClick={() => deleteExpense(expense.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Participants and cost split */}
      <section className="budget-card">
        <h2>People & Equal Cost Split</h2>

        <form onSubmit={addParticipant} className="participant-form">
          <input
            type="text"
            value={newParticipant}
            onChange={event => setNewParticipant(event.target.value)}
            placeholder="Enter participant name"
            aria-label="Participant name"
          />

          <button type="submit" className="budget-button">
            Add Person
          </button>
        </form>

        <div className="split-layout">
          <div className="split-people">
            <h3>Participants ({participantCount})</h3>

            {participants.length === 0 ? (
              <p className="empty-budget">
                No participants added yet.
              </p>
            ) : (
              <div className="participant-list">
                {participants.map(person => (
                  <div className="participant-row" key={person.id}>
                    <span>{person.name}</span>

                    <button
                      type="button"
                      className="remove-participant-button"
                      onClick={() => deleteParticipant(person.id)}
                      aria-label={`Remove ${person.name}`}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="split-breakdown">
            <h3>Cost Breakdown</h3>

            {participantCount === 0 ? (
              <p className="empty-budget">
                Add participants to calculate the cost split.
              </p>
            ) : (
              <>
                <div className="split-amount">
                  <span>Budget Share per Person</span>
                  <strong>{formatCurrency(plannedPerPerson)}</strong>
                </div>

                <div className="split-amount">
                  <span>Expenses per Person</span>
                  <strong>{formatCurrency(actualPerPerson)}</strong>
                </div>

              </>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}

export default Budget
