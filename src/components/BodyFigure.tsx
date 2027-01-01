import { headIds, muscleInfo } from '../data/muscles'
import type { MuscleTarget } from '../data/types'
import { headLevels, LEVEL_NAMES, topLevel } from '../rules/activation'
import { BACK, FRONT, VIEW_WIDTH } from './bodyShapes'

const SPRITE_ID = 'body-shapes'

const VIEWS = [FRONT, BACK]

const variable = (region: string) => `--body-${region.replace('.', '-')}`

function colors(targets: MuscleTarget[]): React.CSSProperties {
  const style: Record<string, string> = {}
  for (const target of targets) {
    if (headIds(target.muscle).length === 0) style[variable(target.muscle)] = `var(--level-${topLevel(target)})`
    for (const [head, level] of Object.entries(headLevels(target))) {
      if (level) style[variable(`${target.muscle}.${head}`)] = `var(--level-${level})`
    }
  }
  return style
}

const describe = (targets: MuscleTarget[]) =>
  `Corpo fronte e retro. ${targets.map((target) => `${muscleInfo(target.muscle).name} ${LEVEL_NAMES[topLevel(target)].toLowerCase()}`).join(', ')}`

/** Forme condivise da tutte le figure. Va inserito una volta sola nella pagina. */
export function BodySprite() {
  return (
    <svg className="sprite" aria-hidden="true">
      <defs>
        <g id={SPRITE_ID}>
          {VIEWS.map(({ outline, shapes }, index) => {
            const half = shapes.map(({ region, d }) => (
              <path key={d} d={d} fill={region ? `var(${variable(region)}, var(--body-muscle))` : 'var(--body-muscle)'} />
            ))
            return (
              <g key={index} transform={`translate(${index * VIEW_WIDTH} 0)`}>
                <path d={outline} fill="var(--body)" />
                {half}
                <g transform={`translate(${VIEW_WIDTH} 0) scale(-1 1)`}>{half}</g>
              </g>
            )
          })}
        </g>
      </defs>
    </svg>
  )
}

type Props = {
  targets: MuscleTarget[]
  width: number
}

export function BodyFigure({ targets, width }: Props) {
  return (
    <svg className="body-figure" role="img" aria-label={describe(targets)} width={width} viewBox={`0 20 ${VIEW_WIDTH * 2} 975`} style={colors(targets)}>
      <use href={`#${SPRITE_ID}`} />
    </svg>
  )
}
