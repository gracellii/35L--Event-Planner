
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import './Budget.css'

function Budget() {
  const { id: eventId } = useParams()
  const budgetUrl = `/api/budget/${eventId}`

  const [totalAmount, setTotalAmount] = useState(0)
  const [budgetInput, setBudgetInput] = useState('')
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

  // Load this event's budget, participants, and expenses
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

  // Save the total budget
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
        body: JSON.stringify({
          totalAmount: amount
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to save budget.')
      }

      setTotalAmount(Number(data.totalAmount))
      setBudgetInput(String(data.totalAmount))
      setError('')
      setSuccess('Budget saved successfully!')
    } catch (error) {
      console.error('Error saving budget:', error)
      setError(error.message)
      setSuccess('')
    }
  }

  // Add a participant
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
        body: JSON.stringify({
          name: newParticipant.trim()
        })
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

  // Toggle participant inclusion
  async function toggleParticipant(id) {
    const participant = participants.find(person => person.id === id)

    if (!participant) return

    try {
      const response = await fetch(
        `${budgetUrl}/participants/${id}`,
        {
          method: 'PUT',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            included: !participant.included
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update participant.')
      }

      setParticipants(previous =>
        previous.map(person =>
          person.id === id ? data : person
        )
      )

      setError('')
      setSuccess('')
    } catch (error) {
      console.error('Error updating participant:', error)
      setError(error.message)
      setSuccess('')
    }
  }

  // Delete a participant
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

  // Add an expense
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

  // Begin editing an expense
  function startEditing(expense) {
    setEditingExpenseId(expense.id)
    setEditExpenseName(expense.name)
    setEditExpenseAmount(String(expense.amount))
    setError('')
    setSuccess('')
  }

  // Cancel editing
  function cancelEditing() {
    setEditingExpenseId(null)
    setEditExpenseName('')
    setEditExpenseAmount('')
  }

  // Save changes to an expense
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

  // Toggle paid status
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

  // Delete an expense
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

  // Calculate expense totals and remaining budget
  const expenseTotal = expenses.reduce(
    (sum, expense) => sum + Number(expense.amount),
    0
  )

  const remainingBudget = totalAmount - expenseTotal

  // Calculate the split using included participants
  const includedParticipants = participants.filter(
    person => person.included
  )

  const participantCount = includedParticipants.length

  const perPersonAmount = participantCount > 0
    ? totalAmount / participantCount
    : 0

  // Format amounts as currency
  function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  return (
    <div className="budget-page">
      <div className="budget-header">
        <div>
          <h1>Budget Tracker</h1>
        </div>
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

      {/* Total budget form */}
      <section className="budget-card">
        <h2>Total Event Budget</h2>

        <form onSubmit={saveBudget} className="budget-form">
          <label htmlFor="budget-amount">
            Enter your total budget ($)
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
              Save Budget
            </button>
          </div>
        </form>

        <div className="total-budget-display">
          <span>Current saved budget</span>
          <strong>{formatCurrency(totalAmount)}</strong>
        </div>
      </section>

      {/* Expense summary */}
      <section className="budget-card">
        <h2>Expense Summary</h2>

        <div className="expense-summary">
          <div>
            <span>Budget Limit</span>
            <strong>{formatCurrency(totalAmount)}</strong>
          </div>

          <div>
            <span>Total Expenses</span>
            <strong>{formatCurrency(expenseTotal)}</strong>
          </div>

          <div>
            <span>
              {remainingBudget < 0 ? 'Over Budget' : 'Remaining Budget'}
            </span>
            <strong className={remainingBudget < 0 ? 'over-budget' : ''}>
              {formatCurrency(Math.abs(remainingBudget))}
              {remainingBudget < 0 ? ' over' : ''}
            </strong>
          </div>
        </div>
      </section>

      {/* Add and manage expenses */}
      <section className="budget-card">
        <h2>Expenses</h2>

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
                      <span>{formatCurrency(Number(expense.amount))}</span>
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

      {/* Participant form */}
      <section className="budget-card">
        <h2>People Sharing the Budget</h2>

        <p className="budget-description">
          Add your co-hosts or other participants, then choose who is
          included in the equal split.
        </p>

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

        <div className="participant-list">
          {participants.length === 0 ? (
            <p className="empty-budget">
              No participants added yet.
            </p>
          ) : (
            participants.map(person => (
              <div className="participant-row" key={person.id}>
                <label className="participant-label">
                  <input
                    type="checkbox"
                    checked={person.included}
                    onChange={() => toggleParticipant(person.id)}
                  />

                  <span className={!person.included ? 'excluded-person' : ''}>
                    {person.name}
                  </span>
                </label>

                <div className="participant-actions">
                  <span>
                    {person.included ? 'Included' : 'Excluded'}
                  </span>

                  <button
                    type="button"
                    className="remove-participant-button"
                    onClick={() => deleteParticipant(person.id)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Equal split calculation */}
      <section className="budget-card split-card">
        <h2>Equal Cost Split</h2>

        <div className="split-summary">
          <div>
            <span>Total Budget</span>
            <strong>{formatCurrency(totalAmount)}</strong>
          </div>

          <div>
            <span>People Included</span>
            <strong>{participantCount}</strong>
          </div>

          <div>
            <span>Contribution Per Person</span>
            <strong>{formatCurrency(perPersonAmount)}</strong>
          </div>
        </div>

        {participantCount === 0 ? (
          <p className="empty-budget">
            Add and include at least one participant to calculate the split.
          </p>
        ) : (
          <div className="split-results">
            <h3>Each Person's Contribution</h3>

            {includedParticipants.map(person => (
              <div className="split-person" key={person.id}>
                <span>{person.name}</span>
                <strong>{formatCurrency(perPersonAmount)}</strong>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default Budget
