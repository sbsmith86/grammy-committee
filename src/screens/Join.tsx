import { useEffect, useState, type FormEvent } from 'react'
import { comeBack, join, memberNames, Refusal } from '../api'
import { categories } from '../ballot'
import { Face, GoButton, Grammy, Gramophone } from '../components'
import { become } from '../membership'
import { navigate } from '../router'

/** The first screen: tap your name if you're in, or join with a new one. */
export function Join() {
  const [members, setMembers] = useState<string[]>([])
  const [name, setName] = useState('')
  const [problem, setProblem] = useState<string>()
  const [busy, setBusy] = useState(false)

  const offline = () => setProblem('Can’t reach the committee. Check your connection and try again.')
  const loadMembers = () => memberNames().then(setMembers, offline)

  useEffect(() => {
    void loadMembers()
  }, [])

  async function enter(token: Promise<string>) {
    setBusy(true)
    setProblem(undefined)
    try {
      become(await token)
      navigate('/', { replace: true })
    } catch (error) {
      if (error instanceof Refusal && error.message === 'name_taken') {
        await loadMembers()
        setProblem(`${name.trim()} is already in. If that’s you, tap your name above.`)
      } else {
        offline()
      }
      setBusy(false)
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    void enter(join(name))
  }

  return (
    <main className="screen join">
      <div className="intro">
        <Gramophone />
        <h1>
          The <Grammy /> <em>Committee</em>
        </h1>
        <p>{categories.length} categories, one pick each</p>
      </div>
      <div className="bottom">
        {members.length > 0 && (
          <section aria-labelledby="already-in">
            <h2 id="already-in">Already in? Tap your name</h2>
            <div className="names">
              {members.map((member) => (
                <button
                  key={member}
                  aria-label={member}
                  disabled={busy}
                  onClick={() => void enter(comeBack(member))}
                >
                  <Face person={{ id: member, name: member }} />
                  {member}
                </button>
              ))}
            </div>
          </section>
        )}
        {problem && <p role="alert">{problem}</p>}
        <form onSubmit={submit}>
          <label htmlFor="name">{members.length > 0 ? 'New here? Add your name' : 'Your name'}</label>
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
      </div>
    </main>
  )
}
