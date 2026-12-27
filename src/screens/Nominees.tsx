import { useLayoutEffect, useRef } from 'react'
import { artistInfo, categories, labels, listenUrl, workKey, type Category } from '../ballot'
import { BackButton, PlayIcon, takeNames, Voters } from '../components'
import type { Membership } from '../membership'
import { people } from '../people'
import { heardCount } from '../progress'
import { navigate } from '../router'

interface Props {
  category: Category
  membership: Membership
  onBack: () => void
}

/** Every category in ballot order, one after another, opened at the given one. */
export function Nominees({ category, ...rest }: Props) {
  const opened = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    opened.current!.scrollIntoView()
  }, [category])

  return categories.map((c) => (
    <section key={c.number} ref={c === category ? opened : undefined} className="screen nominees">
      <CategoryNominees category={c} {...rest} />
    </section>
  ))
}

function CategoryNominees({ category, membership, onBack }: Props) {
  const { progress } = membership
  const everyone = people(membership)
  const heard = heardCount(progress, category)
  const total = category.nominees.length
  const picked = progress.picks[category.number]
  const start = `/category/${category.number}`
  const verb = category.kind === 'video' ? 'Watch' : 'Listen to'

  return (
    <>
      <header className="card gold-light">
        <div className="split">
          <BackButton onClick={onBack} />
          <strong>
            {heard} of {total} heard
          </strong>
        </div>
        <h1>{category.name}</h1>
        <p>{category.description}</p>
        {everyone.length > 0 && <Voters people={everyone} category={category} />}
      </header>
      <div className="list">
        <ul className="fill">
          {category.nominees.map((nominee, i) => {
            const { main, sub = artistInfo(nominee)?.sound } = labels(nominee)
            const take = progress.takes[workKey(category, nominee)]
            const open = () => navigate(`${start}/nominee/${i}`, { from: start })
            return (
              <li key={i} className="nominee-row">
                {/* Plays in YouTube, and leaves the nominee open here to come back to. */}
                <a
                  className="play"
                  href={listenUrl(category, nominee)}
                  target="_blank"
                  rel="noopener"
                  aria-label={`${verb} ${main}`}
                  onClick={open}
                >
                  <span>
                    <PlayIcon size={13} />
                  </span>
                </a>
                <button className="row" onClick={open}>
                  <span className="row-text">
                    <strong>{main}</strong>
                    <small>{sub}</small>
                  </span>
                  <span className={`tag ${take ?? 'new'}`}>{take ? takeNames[take] : 'New'}</span>
                  <svg
                    width="10"
                    height="16"
                    viewBox="0 0 10 16"
                    className="stroke"
                    aria-hidden="true"
                  >
                    <path d="M2 2l6 6-6 6" />
                  </svg>
                </button>
              </li>
            )
          })}
        </ul>
        <div className="dock">
          <button
            className={heard === total ? 'button gold' : 'button outline'}
            onClick={() => navigate(`${start}/pick`, { from: start })}
          >
            {picked ? 'Change my pick' : 'Make my pick'}
          </button>
        </div>
      </div>
    </>
  )
}
