import { useState } from 'react'
import { categories } from '../ballot'
import { Face, Stat } from '../components'
import type { Membership } from '../membership'
import { people } from '../people'

export function Committee({ membership }: { membership: Membership }) {
  const { committee, token, offline } = membership
  const everyone = people(membership).sort((a, b) => b.voted.length - a.voted.length)

  return (
    <div className="screen committee">
      <header className="card ink">
        <h1>The committee</h1>
        <div className="stats">
          <Stat label="Members">{everyone.length}</Stat>
          <Stat label="Votes in">{everyone.reduce((sum, p) => sum + p.voted.length, 0)}</Stat>
          <Stat label="Finished">
            {everyone.filter((p) => p.voted.length === categories.length).length}
          </Stat>
        </div>
        {offline && <p role="status">Offline. This is the last update.</p>}
        {committee && (
          <CopyButton className="button gold" path={`/join/${committee.invite}`}>
            Copy invite link
          </CopyButton>
        )}
      </header>
      <ul>
        {everyone.map((person) => (
          <li key={person.id} className="person">
            <Face person={person} />
            <div className="fill">
              <div className="split">
                <strong>{person.isMe ? `${person.name} (you)` : person.name}</strong>
                <strong>
                  {person.voted.length} of {categories.length}
                </strong>
              </div>
              <div className="bar">
                <span style={{ width: `${(person.voted.length / categories.length) * 100}%` }} />
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="personal">
        <CopyButton className="button outline" path={`/me/${token}`}>
          Copy my personal link
        </CopyButton>
        <p>Opens your ballot on another device. Anyone who has it can vote as you.</p>
      </div>
    </div>
  )
}

function CopyButton(props: { className: string; path: string; children: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      className={props.className}
      onClick={async () => {
        await navigator.clipboard.writeText(`${location.href.split('#')[0]}#${props.path}`)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }}
    >
      {copied ? 'Link copied' : props.children}
    </button>
  )
}
