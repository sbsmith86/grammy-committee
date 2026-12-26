import type { ReactNode } from 'react'
import type { Take } from './progress'
import { navigate } from './router'

export const tabs = [
  { path: '/', name: 'Today' },
  { path: '/missions', name: 'Missions' },
  { path: '/ballot', name: 'Ballot' },
]

export const takeNames: Record<Take, string> = { no: 'Pass', maybe: 'Maybe', love: 'Love' }

/** Along the bottom of tab screens on a phone; across the top of every screen on a desktop. */
export function TabBar({ path, isTab }: { path: string; isTab: boolean }) {
  return (
    <nav className={isTab ? 'tabs' : 'tabs desktop-only'}>
      <strong className="brand desktop-only">The Grammy Committee</strong>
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
export function GoButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button className="button gold" onClick={onClick}>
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

export function Gramophone() {
  return (
    <svg width="124" height="128" viewBox="0 0 124 128" aria-hidden="true">
      <path d="M44 96C36 74 44 62 58 60L84 74L70 82C62 84 58 88 58 96Z" fill="#c7b27d" />
      <path d="M52 64C58 48 62 30 60 12L118 62C100 64 82 72 70 82Z" fill="#c7b27d" />
      <ellipse cx="89" cy="37" rx="39" ry="19" transform="rotate(41 89 37)" fill="#dcd0ac" />
      <ellipse cx="86" cy="41" rx="15" ry="7" transform="rotate(41 86 41)" fill="#222520" />
      <path d="M14 92H90V97H14Z" fill="#fff" />
      <path d="M20 97H84V114H20Z" fill="#c7b27d" />
      <path d="M10 114H94V124H10Z" fill="#dcd0ac" />
      <path d="M84 106H102V96" fill="none" stroke="#c7b27d" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}
