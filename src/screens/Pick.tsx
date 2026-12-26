import { useState } from 'react'
import { labels, workKey, type Category } from '../ballot'
import { BackButton, Bubble, takeNames } from '../components'
import type { Progress } from '../progress'

interface Props {
  category: Category
  progress: Progress
  onBack: () => void
  onPick: (nominee: number) => void
}

export function Pick({ category, progress, onBack, onPick }: Props) {
  const [chosen, setChosen] = useState(progress.picks[category.number]?.nominee)

  return (
    <div className="screen pick">
      <div className="top">
        <BackButton onClick={onBack} />
      </div>
      <div className="paper">
        <h1>{category.name}</h1>
        {category.nominees.map((nominee, i) => {
          const { main, sub } = labels(nominee)
          const take = progress.takes[workKey(category, nominee)]
          return (
            <button
              key={i}
              className="row"
              aria-pressed={i === chosen}
              onClick={() => setChosen(i)}
            >
              <Bubble filled={i === chosen} />
              <span className="row-text">
                <strong>{main}</strong>
                {sub && <small>{sub}</small>}
              </span>
              {take && <strong className="note">{takeNames[take]}</strong>}
            </button>
          )
        })}
      </div>
      <div className="dock bottom">
        <button
          className="button gold"
          disabled={chosen === undefined}
          onClick={() => onPick(chosen!)}
        >
          Lock it in
        </button>
      </div>
    </div>
  )
}
