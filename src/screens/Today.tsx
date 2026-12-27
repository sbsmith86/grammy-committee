import { categories } from '../ballot'
import { GoButton, Grammy, Gramophone, Stat, Voters } from '../components'
import type { Membership } from '../membership'
import { people } from '../people'
import { daysToShow, heardCount, nextCategory, streak, thisWeek } from '../progress'
import { navigate } from '../router'

export function Today({ membership, today }: { membership: Membership; today: string }) {
  const { progress } = membership
  const everyone = people(membership)
  const picked = Object.keys(progress.picks).length
  const days = daysToShow(today)
  const week = thisWeek(progress, today)
  const weeks = streak(progress, today)
  const next = nextCategory(progress)
  const heard = next ? heardCount(progress, next) : 0

  return (
    <div className="screen panels">
      <header className="card ink countdown">
        <div className="split">
          <div className="days">
            <strong>{days}</strong>
            <p>
              {days === 1 ? 'day' : 'days'} to the{' '}
              <span className="show">
                <Grammy />
                ’s
              </span>
            </p>
          </div>
          <Gramophone />
          <button
            className="bell"
            aria-label="Reminders"
            onClick={() => navigate('/reminders')}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" className="stroke" aria-hidden="true">
              <path d="M6 10a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20.5a2.2 2.2 0 0 0 4 0" />
            </svg>
          </button>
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
            <p className="eyebrow">Up next</p>
            <h1>{next.name}</h1>
          </div>
          <div className="stats">
            <Stat label="Nominees">{next.nominees.length}</Stat>
            <Stat label="Already heard">{heard}</Stat>
            <Stat label="New to you">{next.nominees.length - heard}</Stat>
          </div>
          {everyone.length > 0 && (
            <button className="voters" onClick={() => navigate('/committee')}>
              <Voters people={everyone} category={next} />
            </button>
          )}
          <div className="bottom">
            <GoButton onClick={() => navigate(`/category/${next.number}`)}>
              {heard < next.nominees.length ? 'Start listening' : 'Make my pick'}
            </GoButton>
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
