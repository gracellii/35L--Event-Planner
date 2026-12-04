// planning checklist page
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import './PlanningChecklist.css'

function PlanningChecklist() {
  const { id: eventId } = useParams()

  const [tasks, setTasks] = useState([])
  const [title, setTitle] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const tasksUrl = `/api/planning-tasks/${eventId}`

  // Load tasks for this event
  useEffect(() => {
    async function loadTasks() {
      try {
        setLoading(true)
        setError('')

        const response = await fetch(tasksUrl, {
          credentials: 'include'
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Failed to load planning tasks.')
        }

        setTasks(data)
      } catch (error) {
        console.error('Error loading planning tasks:', error)
        setError(error.message)
      } finally {
        setLoading(false)
      }
    }

    loadTasks()
  }, [tasksUrl])

  // Add a new planning task
  async function addTask(event) {
    event.preventDefault()
    setError('')

    if (!title.trim()) {
      setError('Please enter a task title.')
      return
    }

    try {
      const response = await fetch(tasksUrl, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: title.trim()
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to add task.')
      }

      setTasks(prevTasks => [...prevTasks, data])
      setTitle('')
    } catch (error) {
      console.error('Error adding task:', error)
      setError(error.message)
    }
  }

  // Toggle a task between completed and pending
  async function toggleTask(id) {
    setError('')

    const task = tasks.find(task => task.id === id)

    if (!task) return

    try {
      const response = await fetch(`${tasksUrl}/${id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          completed: !task.completed
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update task status.')
      }

      setTasks(prevTasks =>
        prevTasks.map(task =>
          task.id === id ? data : task
        )
      )
    } catch (error) {
      console.error('Error updating task status:', error)
      setError(error.message)
    }
  }

  // Start editing a task
  function startEditing(task) {
    setEditingId(task.id)
    setEditTitle(task.title)
    setError('')
  }

  // Cancel editing
  function cancelEditing() {
    setEditingId(null)
    setEditTitle('')
    setError('')
  }

  // Save edited task title
  async function saveEdit(id) {
    setError('')

    if (!editTitle.trim()) {
      setError('Task title is required.')
      return
    }

    try {
      const response = await fetch(`${tasksUrl}/${id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: editTitle.trim()
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update task.')
      }

      setTasks(prevTasks =>
        prevTasks.map(task =>
          task.id === id ? data : task
        )
      )

      cancelEditing()
    } catch (error) {
      console.error('Error editing task:', error)
      setError(error.message)
    }
  }

  // Delete a task
  async function deleteTask(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this task?'
    )

    if (!confirmed) return

    setError('')

    try {
      const response = await fetch(`${tasksUrl}/${id}`, {
        method: 'DELETE',
        credentials: 'include'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete task.')
      }

      setTasks(prevTasks =>
        prevTasks.filter(task => task.id !== id)
      )

      if (editingId === id) {
        cancelEditing()
      }
    } catch (error) {
      console.error('Error deleting task:', error)
      setError(error.message)
    }
  }

  // Calculate progress
  const completedTasks = tasks.filter(task => task.completed).length
  const totalTasks = tasks.length

  const progress = totalTasks === 0
    ? 0
    : Math.round((completedTasks / totalTasks) * 100)

  return (
    <div className="page-container planning-checklist-page">

      <div className="checklist-header">
        <div>
          <h1>Planning Checklist</h1>
        </div>
      </div>

      <div className="checklist-progress">
        <div className="progress-info">
          <span>
            {completedTasks} of {totalTasks} tasks completed
          </span>

          <span>{progress}%</span>
        </div>

        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <form className="checklist-form" onSubmit={addTask}>
        <h2>Add a Task</h2>

        <div className="checklist-form-row">
          <input
            type="text"
            placeholder="Enter task title..."
            value={title}
            onChange={event => setTitle(event.target.value)}
          />

          <button
            type="submit"
            className="checklist-add-button"
          >
            + Add Task
          </button>
        </div>
      </form>

      {error && (
        <p className="checklist-error" role="alert">
          {error}
        </p>
      )}

      <div className="checklist-tasks">
        <h2>Your Tasks</h2>

        {loading ? (
          <p>Loading tasks...</p>
        ) : tasks.length === 0 ? (
          <p className="checklist-empty">
            No tasks yet. Add your first planning task above!
          </p>
        ) : (
          tasks.map(task => (
            <div className="checklist-task" key={task.id}>

              {editingId === task.id ? (
                <div className="checklist-edit-form">
                  <input
                    type="text"
                    value={editTitle}
                    onChange={event =>
                      setEditTitle(event.target.value)
                    }
                  />

                  <div className="checklist-actions">
                    <button
                      type="button"
                      className="checklist-save-button"
                      onClick={() => saveEdit(task.id)}
                    >
                      Save
                    </button>

                    <button
                      type="button"
                      className="checklist-cancel-button"
                      onClick={cancelEditing}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="checklist-task-content">
                  <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => toggleTask(task.id)}
                    aria-label={`Mark ${task.title} as ${
                      task.completed ? 'pending' : 'complete'
                    }`}
                  />

                  <div className="checklist-task-details">
                    <span
                      className={
                        task.completed
                          ? 'checklist-task-title completed'
                          : 'checklist-task-title'
                      }
                    >
                      {task.title}
                    </span>

                    <span
                      className={
                        task.completed
                          ? 'checklist-status completed-status'
                          : 'checklist-status pending-status'
                      }
                    >
                      {task.completed ? 'Completed' : 'Pending'}
                    </span>
                  </div>

                  <div className="checklist-actions">
                    <button
                      type="button"
                      className="checklist-edit-button"
                      onClick={() => startEditing(task)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="checklist-delete-button"
                      onClick={() => deleteTask(task.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default PlanningChecklist
