import { useEffect, useRef } from 'react'
import { findCategory, workKey } from './ballot'
import { TabBar, tabs } from './components'
import { change, keepSynced, useMembership } from './membership'
import { resave } from './reminders'
import { localDay, nextUnheard, type Take } from './progress'
import { navigate, navigateUp, usePath } from './router'
import { Ballot } from './screens/Ballot'
import { Committee } from './screens/Committee'
import { Done } from './screens/Done'
import { Join } from './screens/Join'
import { Mission } from './screens/Mission'
import { Missions } from './screens/Missions'
import { Nominee } from './screens/Nominee'
import { Pick } from './screens/Pick'
import { Reminders } from './screens/Reminders'
import { Today } from './screens/Today'

export function App() {
  const membership = useMembership()
  const path = usePath()
  const lastTab = useRef('/')
  const isTab = tabs.some((t) => t.path === path)
  const [, section, id = '', step, index] = path.split('/')

  const token = membership?.token

  useEffect(keepSynced, [])
  useEffect(() => {
    // Offline is fine: the last saved settings still stand.
    if (token) resave(token).catch(() => {})
  }, [token])
  useEffect(() => {
    if (isTab) lastTab.current = path
  }, [isTab, path])

  if (!membership) return <Join />
  const { progress } = membership

  return (
    <div className="app">
      <TabBar path={path} isTab={isTab} />
      <main>{screen()}</main>
    </div>
  )

  function screen() {
    const today = localDay(new Date())
    if (section === 'missions') return <Missions progress={progress} />
    if (section === 'ballot') return <Ballot progress={progress} />
    if (section === 'reminders') {
      return <Reminders membership={membership!} onBack={() => navigateUp('/')} />
    }
    if (section === 'committee') return <Committee membership={membership!} />

    const category = section === 'mission' ? findCategory(Number(id)) : undefined
    if (!category) return <Today membership={membership!} today={today} />

    const mission = `/mission/${category.number}`
    const pick = progress.picks[category.number]
    const nominee = category.nominees[Number(index)]

    if (step === 'nominee' && nominee) {
      return (
        <Nominee
          category={category}
          index={Number(index)}
          take={progress.takes[workKey(category, nominee)]}
          onBack={() => navigateUp(mission)}
          onTake={(take: Take) => {
            const takes = { [workKey(category, nominee)]: take }
            change({ takes })
            const updated = { ...progress, takes: { ...progress.takes, ...takes } }
            const next = nextUnheard(updated, category, Number(index) + 1)
            if (next === undefined) navigateUp(mission)
            else navigate(`${mission}/nominee/${next}`, { replace: true })
          }}
        />
      )
    }
    if (step === 'pick') {
      return (
        <Pick
          category={category}
          progress={progress}
          onBack={() => navigateUp(pick ? `${mission}/done` : mission)}
          onPick={(chosen) => {
            change({ picks: { [category.number]: { nominee: chosen, day: pick?.day ?? today } } })
            if (pick) navigateUp(`${mission}/done`)
            else navigate(`${mission}/done`, { replace: true })
          }}
        />
      )
    }
    if (step === 'done' && pick) {
      return (
        <Done
          category={category}
          membership={membership!}
          today={today}
          onBack={() => navigateUp(lastTab.current)}
        />
      )
    }
    return (
      <Mission
        category={category}
        membership={membership!}
        onBack={() => navigateUp(lastTab.current)}
      />
    )
  }
}
