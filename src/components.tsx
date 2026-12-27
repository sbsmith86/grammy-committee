import type { ReactNode } from 'react'
import type { Category } from './ballot'
import type { Person } from './people'
import type { Take } from './progress'
import { navigate } from './router'

export const tabs = [
  { path: '/', name: 'Today' },
  { path: '/missions', name: 'Missions' },
  { path: '/ballot', name: 'Ballot' },
  { path: '/committee', name: 'Committee' },
]

export const takeNames: Record<Take, string> = { no: 'Pass', maybe: 'Maybe', love: 'Love' }

/** Along the bottom of tab screens on a phone; across the top of every screen on a desktop. */
export function TabBar({ path, isTab }: { path: string; isTab: boolean }) {
  return (
    <nav className={isTab ? 'tabs' : 'tabs desktop-only'}>
      <strong className="brand desktop-only">The <Grammy /> Committee</strong>
      {tabs.map((t) => (
        <button
          key={t.path}
          aria-current={t.path === path ? 'page' : undefined}
          onClick={() => navigate(t.path)}
        >
          {t.name}
        </button>
      ))}
    </nav>
  )
}

export function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="stat">
      <span>{label}</span>
      <strong>{children}</strong>
    </div>
  )
}

export function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button className="back" aria-label="Back" onClick={onClick}>
      <svg width="24" height="24" viewBox="0 0 24 24" className="stroke" aria-hidden="true">
        <path d="M15 5l-7 7 7 7" />
      </svg>
    </button>
  )
}

/** The main action on a screen: a gold pill with an arrow in a white circle. */
export function GoButton(props: { children: ReactNode; onClick?: () => void; disabled?: boolean }) {
  const { children, onClick, disabled } = props
  return (
    <button className="button gold" onClick={onClick} disabled={disabled}>
      {children}
      <span className="button-arrow" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 16 16" className="stroke">
          <path d="M3 13L13 3M5 3H13V11" />
        </svg>
      </span>
    </button>
  )
}

export function PlayIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={(size * 18) / 16} viewBox="0 0 16 18" aria-hidden="true">
      <path d="M1 1L15 9L1 17Z" fill="currentColor" />
    </svg>
  )
}

export function Bubble({ filled }: { filled: boolean }) {
  return <span className={filled ? 'bubble filled' : 'bubble'} aria-hidden="true" />
}

type Named = Pick<Person, 'id' | 'name'> & Partial<Person>

/** A person as the first letter of their name. Yours is gold. */
export function Face({ person }: { person: Named }) {
  return (
    <span className={person.isMe ? 'face me' : 'face'} title={person.name}>
      {[...person.name][0]!.toUpperCase()}
    </span>
  )
}

export function Faces({ people }: { people: Named[] }) {
  return (
    <span className="faces" role="img" aria-label={people.map((p) => p.name).join(', ')}>
      {people.map((p) => (
        <Face key={p.id} person={p} />
      ))}
    </span>
  )
}

interface VotersProps {
  people: Person[]
  category: Category
}

export function VotedText({ people, category }: VotersProps) {
  const voted = people.filter((p) => p.voted.includes(category.number))
  return (
    <strong>
      {voted.length} of {people.length} voted
    </strong>
  )
}

/** Who has voted in a category, never what they voted for. */
export function Voters({ people, category }: VotersProps) {
  return (
    <span className="split">
      <Faces people={people.filter((p) => p.voted.includes(category.number))} />
      <VotedText people={people} category={category} />
    </span>
  )
}

/** The name as lettering, with the G, A and Y standing out. */
export function Grammy() {
  return (
    <span className="grammy" role="img" aria-label="Grammy">
      <b>G</b>r<b>A</b>mm<b>Y</b>
    </span>
  )
}

const horn =
  'M60 12C62 33 58 50 48 64C40 75 41 86 43 97H59C58 89 61 84 69 80C84 71 100 65 118 62Z'

/** The horn's opening: petals from its throat to its rim, one per color around the wheel. */
const petals = Array.from({ length: 12 }, (_, i) => {
  const rim = (turn: number, reach = 1) => {
    const [x, y] = [38 * reach * Math.cos(turn), 25 * reach * Math.sin(turn)]
    const tilt = (41 * Math.PI) / 180
    return [
      89 + x * Math.cos(tilt) - y * Math.sin(tilt),
      37 + x * Math.sin(tilt) + y * Math.cos(tilt),
    ].map((n) => n.toFixed(1))
  }
  const turn = (step: number) => (step * Math.PI) / 6
  return {
    path: `M82 45L${rim(turn(i))}Q${rim(turn(i + 0.5), 1.13)} ${rim(turn(i + 1))}Z`,
    gold: i % 2 ? '#dcd0ac' : '#cdbb87',
    tint: `hsl(${i * 30} 90% 62%)`,
  }
})

/** A gold gramophone with a rainbow horn, and a shine that passes over it. */
export function Gramophone() {
  return (
    <svg className="gramophone" width="124" height="128" viewBox="0 0 124 128" aria-hidden="true">
      <defs>
        <linearGradient id="horn-gold" x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0" stopColor="#a8935c" />
          <stop offset="0.5" stopColor="#c7b27d" />
          <stop offset="1" stopColor="#a8935c" />
        </linearGradient>
        <linearGradient id="rainbow">
          <stop offset="0" stopColor="#f0527f" />
          <stop offset="0.25" stopColor="#f7953f" />
          <stop offset="0.45" stopColor="#f5d93f" />
          <stop offset="0.65" stopColor="#4cc27a" />
          <stop offset="0.82" stopColor="#3f9df0" />
          <stop offset="1" stopColor="#9a62e0" />
        </linearGradient>
        <linearGradient id="shine">
          <stop offset="0" stopColor="#f0527f" stopOpacity="0" />
          <stop offset="0.2" stopColor="#f7953f" stopOpacity="0.6" />
          <stop offset="0.38" stopColor="#f5d93f" stopOpacity="0.65" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="0.62" stopColor="#4cc27a" stopOpacity="0.6" />
          <stop offset="0.8" stopColor="#3f9df0" stopOpacity="0.6" />
          <stop offset="1" stopColor="#9a62e0" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="to-rim" gradientUnits="userSpaceOnUse" cx="82" cy="45" r="46">
          <stop offset="0.2" stopColor="#000" />
          <stop offset="0.85" stopColor="#fff" />
        </radialGradient>
        <mask id="near-rim">
          <rect width="124" height="128" fill="url(#to-rim)" />
        </mask>
        <clipPath id="gramophone-shape">
          <path d={horn} />
          {petals.map(({ path }) => (
            <path key={path} d={path} />
          ))}
          <path d="M14 92H90V97H84V114H94V124H10V114H20V97H14Z" />
        </clipPath>
      </defs>
      <path d={horn} fill="url(#horn-gold)" />
      <path
        d="M66 34C66 50 60 60 53 69C47 77 47 86 48 92"
        fill="none"
        stroke="url(#rainbow)"
        strokeWidth="4.5"
        strokeLinecap="round"
        opacity="0.9"
      />
      {petals.map(({ path, gold }) => (
        <path key={path} d={path} fill={gold} />
      ))}
      <g mask="url(#near-rim)" opacity="0.95">
        {petals.map(({ path, tint }) => (
          <path key={path} d={path} fill={tint} />
        ))}
      </g>
      <path d="M14 92H90V97H14Z" fill="#fff" />
      <path d="M20 97H84V114H20Z" fill="#c7b27d" />
      <path d="M20 97H84V102H20Z" fill="url(#rainbow)" />
      <path d="M10 114H94V124H10Z" fill="#dcd0ac" />
      <path d="M84 106H102V96" fill="none" stroke="#c7b27d" strokeWidth="4" strokeLinecap="round" />
      <g clipPath="url(#gramophone-shape)">
        <g transform="skewX(-14)">
          <rect className="shine" x="-44" width="44" height="128" fill="url(#shine)" />
        </g>
      </g>
      <ellipse cx="82" cy="45" rx="10" ry="6" transform="rotate(41 82 45)" fill="#222520" />
    </svg>
  )
}
