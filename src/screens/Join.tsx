import { useEffect, useState, type FormEvent } from 'react'
import { join, memberNames, Refusal } from '../api'
import { categories } from '../ballot'
import { Faces, GoButton, Gramophone } from '../components'
import { become } from '../membership'
import { navigate } from '../router'

const problems: Record<string, string> = {
  name_taken: 'Someone here already has that name. If it was you, open your personal link instead.',
  offline: 'Can’t reach the committee. Check your connection and try again.',
}

/** The first screen: join with a name, or pick up where you left off with your personal link. */
export function Join() {
  const [members, setMembers] = useState<string[]>([])
  const [name, setName] = useState('')
  const [link, setLink] = useState<string>()
  const [problem, setProblem] = useState<string>()
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    memberNames().then(setMembers, () => setProblem(problems.offline))
  }, [])

  async function submitName(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setProblem(undefined)
    try {
      become(await join(name))
      navigate('/', { replace: true })
    } catch (error) {
      setProblem((error instanceof Refusal && problems[error.message]) || problems.offline)
      setBusy(false)
    }
  }

  function openLink(event: FormEvent) {
    event.preventDefault()
    const path = link?.match(/#(\/me\/[\w-]+)/)?.[1]
    if (path) navigate(path, { replace: true })
    else setProblem('That isn’t a personal link.')
  }

  return (
    <main className="screen join">
      <div className="intro">
        <Gramophone />
        <h1>
          The Grammy <em>Committee</em>
        </h1>
        <p>{categories.length} categories, one pick each</p>
        {members.length > 0 && (
          <div className="split">
            <Faces people={members.map((m) => ({ id: m, name: m }))} />
            <strong>{members.length} already in</strong>
          </div>
        )}
      </div>
      <div className="bottom">
        {link === undefined ? (
          <form onSubmit={submitName}>
            <label htmlFor="name">Your name</label>
            <input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={20}
              autoComplete="given-name"
              required
              pattern=".*\S.*"
            />
            <GoButton disabled={busy}>Join</GoButton>
          </form>
        ) : (
          <form onSubmit={openLink}>
            <label htmlFor="link">Your personal link</label>
            <input
              id="link"
              type="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              required
            />
            <GoButton>Open</GoButton>
          </form>
        )}
        {problem && <p role="alert">{problem}</p>}
        <button
          className="button plain"
          onClick={() => {
            setProblem(undefined)
            setLink(link === undefined ? '' : undefined)
          }}
        >
          {link === undefined ? 'I have a personal link' : 'Join with a name'}
        </button>
      </div>
    </main>
  )
}
