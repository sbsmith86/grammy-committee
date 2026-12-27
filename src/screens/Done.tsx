import { categories, labels, type Category } from '../ballot'
import { BackButton, Faces, GoButton, Stat, VotedText } from '../components'
import type { Membership } from '../membership'
import { people, tally } from '../people'
import { heardCount, nextCategory, rank, thisWeek } from '../progress'
import { navigate } from '../router'

interface Props {
  category: Category
  membership: Membership
  today: string
  onBack: () => void
}

export function Done({ category, membership, today, onBack }: Props) {
  const { progress, offline } = membership
  const { main, sub } = labels(category.nominees[progress.picks[category.number]!.nominee]!)
  const picked = Object.keys(progress.picks).length
  const week = thisWeek(progress, today)
  const { name, next: nextRank } = rank(picked)
  const next = nextCategory(progress)

  const everyone = people(membership)
  const votes = tally(membership, category.number)
  const shown = votes.reduce((sum, v) => sum + v.voters.length, 0)
  const missing = everyone.filter((p) => p.voted.includes(category.number)).length - shown

  return (
    <div className="screen done">
      <div className="split">
        <BackButton onClick={onBack} />
        <strong>
          {picked} of {categories.length} picked
        </strong>
      </div>
      <div>
        <strong>{category.name}</strong>
        <h1 className={main.length > 22 ? 'title small' : 'title medium'}>{main}</h1>
        {sub && <p className="subtitle">{sub}</p>}
      </div>
      <section className="votes">
        <div className="split">
          <h2>Committee votes</h2>
          <VotedText people={everyone} category={category} />
        </div>
        {votes.map(({ nominee, voters }) => (
          <div key={nominee}>
            <div className="split">
              <strong>{labels(category.nominees[nominee]!).main}</strong>
              <Faces people={voters} />
            </div>
            <div className="bar">
              <span style={{ width: `${(voters.length / everyone.length) * 100}%` }} />
            </div>
          </div>
        ))}
        {missing > 0 && (
          <p role="status">
            {offline
              ? 'You’re offline. The other votes will show when you’re back.'
              : 'Getting the other votes'}
          </p>
        )}
      </section>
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
            <GoButton onClick={() => navigate(`/category/${next.number}`, { replace: true })}>
              Next category
            </GoButton>
          </>
        ) : (
          <GoButton onClick={() => navigate('/ballot', { replace: true })}>See my ballot</GoButton>
        )}
        <button
          className="button plain"
          onClick={() => navigate(`/category/${category.number}/pick`)}
        >
          Change my pick
        </button>
      </div>
    </div>
  )
}
