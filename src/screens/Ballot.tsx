import { categories, findCategory, groups, labels, type Category } from '../ballot'
import { Bubble, Stat } from '../components'
import { heardCount, type Progress } from '../progress'
import { navigate } from '../router'

export function Ballot({ progress }: { progress: Progress }) {
  return (
    <div className="screen ballot">
      <header className="card gold-light">
        <h1>My ballot</h1>
        <div className="stats">
          <Stat label="Picked">
            {Object.keys(progress.picks).length} of {categories.length}
          </Stat>
          <Stat label="Locks">Feb 7, 2:30 PM ET</Stat>
        </div>
      </header>
      <div className="groups">
        {groups.map((group) => (
          <section key={group.name}>
            <h2 className="group">
              <span>{group.name}</span>
              <span>
                {group.numbers.filter((n) => progress.picks[n]).length} of {group.numbers.length}
              </span>
            </h2>
            {group.numbers.map((number) => {
              const category = findCategory(number)!
              const start = `/category/${number}`
              const picked = !!progress.picks[number]
              return (
                <button
                  key={number}
                  className="row"
                  onClick={() => navigate(picked ? `${start}/done` : start)}
                >
                  <Bubble filled={picked} />
                  <span className="row-text">
                    <strong>{category.name}</strong>
                    <small>{status(category, progress)}</small>
                  </span>
                </button>
              )
            })}
          </section>
        ))}
      </div>
    </div>
  )
}

function status(category: Category, progress: Progress): string {
  const pick = progress.picks[category.number]
  if (pick) {
    const { main, sub } = labels(category.nominees[pick.nominee]!)
    return [main, sub].filter(Boolean).join(', ')
  }
  const total = category.nominees.length
  const unheard = total - heardCount(progress, category)
  return unheard ? `${unheard} new of ${total}` : 'All heard'
}
