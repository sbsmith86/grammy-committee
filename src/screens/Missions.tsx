import { categories, findCategory, groups, labels, type Category } from '../ballot'
import { Bubble } from '../components'
import { heardCount, type Progress } from '../progress'
import { navigate } from '../router'

export function Missions({ progress }: { progress: Progress }) {
  return (
    <div className="screen body">
      <div className="split">
        <h1>Missions</h1>
        <strong>
          {Object.keys(progress.picks).length} of {categories.length}
        </strong>
      </div>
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
              const mission = `/mission/${number}`
              const picked = !!progress.picks[number]
              return (
                <button
                  key={number}
                  className="row"
                  onClick={() => navigate(picked ? `${mission}/done` : mission)}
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
  if (pick) return labels(category.nominees[pick.nominee]!).main
  const total = category.nominees.length
  const unheard = total - heardCount(progress, category)
  return unheard ? `${unheard} new of ${total}` : 'All heard'
}
