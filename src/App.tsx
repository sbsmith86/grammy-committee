import { useEffect, useRef, useState } from 'react'
import { findCategory, workKey } from './ballot'
import { TabBar, tabs } from './components'
import { localDay, nextUnheard, type Progress, type Take } from './progress'
import { navigate, navigateUp, usePath } from './router'
import { Ballot } from './screens/Ballot'
import { Done } from './screens/Done'
import { Mission } from './screens/Mission'
import { Missions } from './screens/Missions'
import { Nominee } from './screens/Nominee'
import { Pick } from './screens/Pick'
import { Today } from './screens/Today'
import { load, save } from './storage'

export function App() {
  const [progress, setProgress] = useState(load)
  const path = usePath()
  const lastTab = useRef('/')
  const isTab = tabs.some((t) => t.path === path)

  useEffect(() => save(progress), [progress])
  useEffect(() => {
    if (isTab) lastTab.current = path
  }, [isTab, path])

  return (
    <div className="app">
      <TabBar path={path} isTab={isTab} />
      <main>{screen()}</main>
    </div>
  )

  function screen() {
    const [, section, number, step, index] = path.split('/')
    if (section === 'missions') return <Missions progress={progress} />
    if (section === 'ballot') return <Ballot progress={progress} />

    const category = section === 'mission' ? findCategory(Number(number)) : undefined
    if (!category) return <Today progress={progress} today={localDay(new Date())} />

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
            const updated: Progress = {
              ...progress,
              takes: { ...progress.takes, [workKey(category, nominee)]: take },
            }
            setProgress(updated)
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
          onBack={() => navigateUp(lastTab.current === '/ballot' ? '/ballot' : mission)}
          onPick={(chosen) => {
            const day = pick?.day ?? localDay(new Date())
            setProgress({
              ...progress,
              picks: { ...progress.picks, [category.number]: { nominee: chosen, day } },
            })
            if (pick) navigateUp('/ballot')
            else navigate(`${mission}/done`, { replace: true })
          }}
        />
      )
    }
    if (step === 'done' && pick) {
      return <Done category={category} progress={progress} today={localDay(new Date())} />
    }
    return (
      <Mission category={category} progress={progress} onBack={() => navigateUp(lastTab.current)} />
    )
  }
}
