import { alsoUpFor, artistInfo, labels, listenUrl, type Category } from '../ballot'
import { BackButton, PlayIcon, takeNames } from '../components'
import type { Take } from '../progress'

interface Props {
  category: Category
  index: number
  take?: Take
  onBack: () => void
  onTake: (take: Take) => void
}

export function Nominee({ category, index, take, onBack, onTake }: Props) {
  const nominee = category.nominees[index]!
  const { main, sub } = labels(nominee)
  const artist = artistInfo(nominee)
  const facts = [
    ['From', artist?.from],
    ['Sound', artist?.sound],
    ['Start with', category.kind === 'person' && artist?.startWith],
    ['Written by', nominee.songwriters],
    ['Original by', nominee.originalArtist],
    ['Also up for', summarize(alsoUpFor(category, nominee))],
  ].filter(([, value]) => value)

  return (
    <div className="screen panels">
      <header className="card ink">
        <div className="split">
          <BackButton onClick={onBack} />
          <strong>
            {index + 1} of {category.nominees.length}
          </strong>
        </div>
        <h1 className={`title ${titleSize(main)}`}>{main}</h1>
        {sub && <p className="subtitle">{sub}</p>}
        <a
          className="button gold"
          href={listenUrl(category, nominee)}
          target="_blank"
          rel="noopener"
        >
          <PlayIcon size={16} />
          {category.kind === 'video' ? 'Watch' : 'Listen'}
        </a>
      </header>
      <div className="fill details">
        <dl className="facts">
          {facts.map(([name, value]) => (
            <div key={name as string}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <div className="takes">
          <strong>Your take</strong>
          <div>
            {(Object.keys(takeNames) as Take[]).map((t) => (
              <button key={t} aria-pressed={t === take} onClick={() => onTake(t)}>
                {takeNames[t]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function titleSize(title: string): string {
  if (title.length > 26) return 'small'
  return title.length > 14 ? 'medium' : 'large'
}

function summarize(names: string[]): string {
  if (names.length <= 2) return names.join(', ')
  return `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`
}
