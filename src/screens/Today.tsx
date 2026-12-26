import { categories } from '../ballot'
import { GoButton, Gramophone, Stat } from '../components'
import { daysToShow, heardCount, nextMission, streak, thisWeek, type Progress } from '../progress'
import { navigate } from '../router'

export function Today({ progress, today }: { progress: Progress; today: string }) {
  const picked = Object.keys(progress.picks).length
  const days = daysToShow(today)
  const week = thisWeek(progress, today)
  const weeks = streak(progress, today)
  const next = nextMission(progress)
  const heard = next ? heardCount(progress, next) : 0

  return (
    <div className="screen panels">
      <header className="card ink countdown">
        <div className="split">
          <div className="days">
            <strong>{days}</strong>
            <span>{days === 1 ? 'day' : 'days'} to the Grammys</span>
          </div>
          <Gramophone />
        </div>
        <div className="dots" role="img" aria-label={`${picked} of ${categories.length} picked`}>
          {categories.map((c, i) => (
            <span key={c.number} className={i < picked ? 'filled' : undefined} />
          ))}
        </div>
        <div className="split">
          <Stat label="Picked">
            {picked} of {categories.length}
          </Stat>
          <Stat label="This week">
            {week.picked} of {week.goal}
          </Stat>
          <Stat label="Streak">
            {weeks} {weeks === 1 ? 'week' : 'weeks'}
          </Stat>
        </div>
      </header>
      {next ? (
        <section className="fill body">
          <div>
            <p className="eyebrow">Next mission</p>
            <h1>{next.name}</h1>
          </div>
          <div className="stats">
            <Stat label="Nominees">{next.nominees.length}</Stat>
            <Stat label="Already heard">{heard}</Stat>
            <Stat label="New to you">{next.nominees.length - heard}</Stat>
          </div>
          <div className="bottom">
            <GoButton onClick={() => navigate(`/mission/${next.number}`)}>Start mission</GoButton>
          </div>
        </section>
      ) : (
        <section className="fill body">
          <h1>Ballot complete</h1>
          <div className="bottom">
            <GoButton onClick={() => navigate('/ballot')}>See my ballot</GoButton>
          </div>
        </section>
      )}
    </div>
  )
}
