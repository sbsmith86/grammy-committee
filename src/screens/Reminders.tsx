import { useState } from 'react'
import { BackButton, GoButton } from '../components'
import type { Membership } from '../membership'
import { nextCategory } from '../progress'
import { categoryReminder } from '../reminder'
import {
  availability,
  changeSettings,
  turnOff,
  turnOn,
  useReminders,
  type Availability,
  type ReminderSettings,
} from '../reminders'

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const kinds = [
  { key: 'mission', name: 'Next category', when: 'On your days' },
  { key: 'streak', name: 'Streak at risk', when: 'Sunday, if short of the goal' },
  { key: 'last_call', name: 'Last call', when: 'Feb 6, if picks are missing' },
] as const

const obstacles: Record<Exclude<Availability, 'ready'>, string> = {
  install:
    'Reminders need the app on your Home Screen. Tap Share, then Add to Home Screen, and turn them on there.',
  blocked: 'Notifications are blocked. Allow them for this app in your device’s settings.',
  unsupported: 'This browser can’t show reminders.',
}

function clock(at: string): string {
  const [hours, minutes] = at.split(':').map(Number)
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })
}

interface Props {
  membership: Membership
  onBack: () => void
}

export function Reminders({ membership: { token, progress }, onBack }: Props) {
  const { on, settings } = useReminders()
  const [available, setAvailable] = useState(availability)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const usable = available === 'ready'
  const next = nextCategory(progress)
  const preview = next && categoryReminder(progress, next)

  async function attempt(action: Promise<unknown>) {
    setFailed(false)
    try {
      await action
    } catch {
      setFailed(true)
    }
    setAvailable(availability())
  }

  const change = (changes: Partial<ReminderSettings>) =>
    void attempt(changeSettings(token, changes))

  async function flip() {
    setBusy(true)
    await attempt(on ? turnOff() : turnOn(token))
    setBusy(false)
  }

  return (
    <div className="screen reminders">
      <header className="card ink">
        <BackButton onClick={onBack} />
        <h1>Reminders</h1>
        {preview && (
          <div className="notification">
            <div className="split">
              <small>The Grammy Committee</small>
              <small>{clock(settings.at)}</small>
            </div>
            <strong>{preview.title}</strong>
            <span>{preview.body}</span>
          </div>
        )}
        {!usable ? (
          <p role="status">{obstacles[available]}</p>
        ) : on ? (
          <button className="button plain" disabled={busy} onClick={() => void flip()}>
            Turn off reminders
          </button>
        ) : (
          <GoButton disabled={busy} onClick={() => void flip()}>
            Turn on reminders
          </GoButton>
        )}
        {failed && <p role="alert">That didn’t save. Check your connection and try again.</p>}
      </header>
      {usable && (
        <div className="fill body">
          <fieldset>
            <legend>Days</legend>
            <div className="week">
              {days.map((day, i) => {
                const chosen = settings.days.includes(i)
                return (
                  <button
                    key={day}
                    aria-label={day}
                    aria-pressed={chosen}
                    onClick={() =>
                      change({
                        days: chosen
                          ? settings.days.filter((d) => d !== i)
                          : [...settings.days, i].sort(),
                      })
                    }
                  >
                    {day[0]}
                  </button>
                )
              })}
            </div>
          </fieldset>
          <label className="split">
            <strong>Time</strong>
            <input
              type="time"
              value={settings.at}
              onChange={(e) => e.target.value && change({ at: e.target.value })}
            />
          </label>
          <div>
            {kinds.map(({ key, name, when }) => (
              <button
                key={key}
                className="switch"
                role="switch"
                aria-checked={settings[key]}
                onClick={() => change({ [key]: !settings[key] })}
              >
                <span className="row-text">
                  <strong>{name}</strong>
                  <small>{when}</small>
                </span>
                <span className="track" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
