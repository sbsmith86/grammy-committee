import { categories, labels, type Category } from '../ballot'
import { GoButton, Stat } from '../components'
import { heardCount, nextMission, rank, thisWeek, type Progress } from '../progress'
import { navigate } from '../router'

interface Props {
  category: Category
  progress: Progress
  today: string
}

export function Done({ category, progress, today }: Props) {
  const { main, sub } = labels(category.nominees[progress.picks[category.number]!.nominee]!)
  const picked = Object.keys(progress.picks).length
  const week = thisWeek(progress, today)
  const { name, next: nextRank } = rank(picked)
  const next = nextMission(progress)

  return (
    <div className="screen done">
      <div>
        <strong>{category.name}</strong>
        <h1 className={main.length > 22 ? 'title small' : 'title medium'}>{main}</h1>
        {sub && <p className="subtitle">{sub}</p>}
      </div>
      <div className="medal">
        <div>
          <strong>{picked}</strong>
          <span>of {categories.length} picked</span>
        </div>
      </div>
      <div className="split">
        <Stat label="This week">
          {week.picked} of {week.goal}
        </Stat>
        <Stat label="Rank">{name}</Stat>
        <Stat label="Next rank">
          {nextRank ? `${nextRank.toGo} to ${nextRank.name}` : 'Top rank'}
        </Stat>
      </div>
      <div className="bottom">
        {next ? (
          <>
            <div className="split">
              <strong>{next.name}</strong>
              <strong>{next.nominees.length - heardCount(progress, next)} new</strong>
            </div>
            <GoButton onClick={() => navigate(`/mission/${next.number}`, { replace: true })}>
              Next mission
            </GoButton>
            <button className="button plain" onClick={() => navigate('/', { replace: true })}>
              Done for today
            </button>
          </>
        ) : (
          <GoButton onClick={() => navigate('/ballot', { replace: true })}>See my ballot</GoButton>
        )}
      </div>
    </div>
  )
}
