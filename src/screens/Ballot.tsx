import { categories, labels } from '../ballot'
import { Bubble, Stat } from '../components'
import type { Progress } from '../progress'
import { navigate } from '../router'

export function Ballot({ progress }: { progress: Progress }) {
  return (
    <div className="screen">
      <header className="card gold-light">
        <h1>My ballot</h1>
        <div className="stats">
          <Stat label="Picked">
            {Object.keys(progress.picks).length} of {categories.length}
          </Stat>
          <Stat label="Locks">Feb 7, 2:30 PM ET</Stat>
        </div>
      </header>
      <div className="ballot-rows">
        {categories.map((category) => {
          const pick = progress.picks[category.number]
          const nominee = pick && labels(category.nominees[pick.nominee]!)
          const mission = `/mission/${category.number}`
          return (
            <button
              key={category.number}
              className="row wide"
              onClick={() => navigate(pick ? `${mission}/pick` : mission)}
            >
              <Bubble filled={!!pick} />
              <span className="row-text">
                <small>{category.name}</small>
                <strong>
                  {nominee ? [nominee.main, nominee.sub].filter(Boolean).join(', ') : 'No pick yet'}
                </strong>
              </span>
              <strong className="note">{pick ? 'Change' : 'Start'}</strong>
            </button>
          )
        })}
      </div>
    </div>
  )
}
