// Story 8: the host and co-host see the share link, the counts, and names by status
// [GenAI Use] Prompt: "Role: React developer. Context: api.getRsvpRoster(eventId) returns { token, counts, roster } and only works for the host and co-host. Task: write the host's RSVP page with a copyable share link, the three counts, and attendee names grouped under Attending, Maybe and Declined, refreshing on its own so new RSVPs show up."
// [GenAI Use] LLM Response Start
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { api } from '../../api.js'

const GROUPS = [
  { key: 'attending', label: 'Attending' },
  { key: 'maybe', label: 'Maybe' },
  { key: 'declined', label: 'Declined' },
]

export default function RsvpRoster() {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    function load() {
      api
        .getRsvpRoster(id)
        .then((result) => setData(result))
        .catch((err) => setError(err.message))
    }
    load()
    const timer = setInterval(load, 5000) // check every 5 seconds so new RSVPs appear
    return () => clearInterval(timer)     // stop checking when the page closes
  }, [id])

  if (error && !data) return <div className="alert alert-error" role="alert">{error}</div>
  if (!data) return <p className="muted">Loading RSVPs...</p>

  const link = `${window.location.origin}/rsvp/${data.token}`

  async function copyLink() {
    await navigator.clipboard.writeText(link)
    setCopied(true)
  }

  return (
    <>
      <h1 className="display">RSVPs</h1>

      <div className="card">
        <label htmlFor="rsvp-link">Share this link with your guests</label>
        <input id="rsvp-link" readOnly value={link} onFocus={(e) => e.target.select()} />
        <button type="button" className="btn btn-secondary" onClick={copyLink}>
          {copied ? 'Copied!' : 'Copy link'}
        </button>
      </div>

      {GROUPS.map((group) => (
        <section key={group.key}>
          <h2 className="display section-title">
            {group.label} ({data.counts[group.key]})
          </h2>
          {data.roster[group.key].length === 0 ? (
            <p className="muted">No one yet.</p>
          ) : (
            <ul>
              {data.roster[group.key].map((person) => (
                <li key={person.email}>{person.name || person.email}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </>
  )
}
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: I tested it side by side with the guest page. 
// The guest's name showed under the right group and the page updated on 
// its own within a few seconds. I also checked that only the host can open it. 
// I wasnt really sure how i could test this at first but then I becasue I couldnt have 
// two different accounts in the same browser, i opened a private window and logged in as a guest.