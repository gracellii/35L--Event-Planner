// Story 8: a guest opens the share link and picks Attending, Maybe or Declined
// [GenAI Use] Prompt: "Role: React developer. Context: our event planner (React + Vite) has api.getRsvp(token) and api.setRsvp(token, status). Task: write the page a logged-in guest sees at /rsvp/:token, showing the event and three buttons (Attending, Maybe, Declined) that save and can be changed. Criteria: match our existing CSS classes."
// [GenAI Use] LLM Response Start
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { api } from '../../api.js'
import { formatWhen } from '../../format.js'

const OPTIONS = [
  { value: 'attending', label: 'Attending' },
  { value: 'maybe', label: 'Maybe' },
  { value: 'declined', label: 'Declined' },
]

export default function RsvpPage() {
  const { token } = useParams()
  const [event, setEvent] = useState(null)
  const [status, setStatus] = useState(null)
  const [counts, setCounts] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .getRsvp(token)
      .then((data) => {
        setEvent(data.event)
        setStatus(data.status)
        setCounts(data.counts)
      })
      .catch((err) => setError(err.message))
  }, [token])

  async function choose(value) {
    setMessage('')
    setError('')
    try {
      const data = await api.setRsvp(token, value)
      setStatus(data.status)
      setCounts(data.counts)
      setMessage('Your RSVP is saved. You can change it any time.')
    } catch (err) {
      setError(err.message)
    }
  }

  if (error && !event) {
    return (
      <main className="container">
        <div className="card empty">
          <h2 className="display">RSVP link not found</h2>
          <p className="muted">{error}</p>
        </div>
      </main>
    )
  }

  if (!event) return <main className="container"><p className="muted">Loading...</p></main>

  return (
    <main className="container tight">
      <section className="card">
        <h1 className="display">{event.name}</h1>
        <p className="ticket-meta">{formatWhen(event, true)}</p>
        {event.location && <p className="ticket-meta">{event.location}</p>}
        {event.description && <p>{event.description}</p>}

        <h2 className="display section-title">Are you coming?</h2>
        <div className="actions">
          {OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={status === option.value ? 'btn btn-primary' : 'btn btn-secondary'}
              aria-pressed={status === option.value}
              onClick={() => choose(option.value)}
            >
              {option.label} ({counts[option.value]})
            </button>
          ))}
        </div>

                {message && <div className="alert alert-success" role="status">{message}</div>}
        {error && <div className="alert alert-error" role="alert">{error}</div>}
      </section>
    </main>
  )
}
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: I tested this with a second account: choosing Attending, 
// then Maybe, then Declined updated my status and the counts each time. Additionally, 
// unfamiliar with the code that was given, I broke and review it understanding how it works.
