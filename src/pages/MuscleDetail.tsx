import { Navigate, useParams } from 'react-router'
import { BodyFigure } from '../components/BodyFigure'
import { DEEP_REGIONS } from '../components/bodyShapes'
import { Button } from '../components/Button'
import { LevelPicker } from '../components/LevelPicker'
import { Screen } from '../components/Screen'
import { type MuscleId, muscleInfo } from '../data/muscles'
import type { MuscleTarget } from '../data/types'
import { useGoBack } from '../lib/navigation'
import { headLevels, makeTarget, setLevel } from '../rules/activation'

type Props = {
  name: string
  muscles: MuscleTarget[]
  onChange: (target: MuscleTarget) => void
  onRemove: (muscle: MuscleId) => void
  fallback: string
}

export function MuscleDetail({ name, muscles, onChange, onRemove, fallback }: Props) {
  const { muscle } = useParams()
  const goBack = useGoBack(fallback)
  const target = muscles.find((candidate) => candidate.muscle === muscle)
  if (!target) return <Navigate to={fallback} replace />
  const info = muscleInfo(target.muscle)
  const levels = headLevels(target)

  return (
    <Screen title={info.name} subtitle={name} onBack={() => goBack()} footer={<Button onClick={() => goBack()}>Fatto</Button>}>
      <div className="figure">
        <BodyFigure targets={[target]} width={260} />
      </div>
      <section className="group">
        <h2>Quanto lavora</h2>
        <LevelPicker
          label={`Attivazione di ${info.name}`}
          value={typeof target.level === 'string' ? target.level : null}
          onChange={(level) => onChange(makeTarget(target.muscle, level))}
        />
      </section>
      {info.heads && (
        <section className="group">
          <h2>Fasci (facoltativo)</h2>
          <p className="hint">Tocca di nuovo un livello per escludere il fascio.</p>
          {Object.entries(info.heads).map(([head, headName]) => {
            const current = levels[head] ?? null
            return (
              <div key={head} className="head">
                <span>
                  {headName}
                  {DEEP_REGIONS.includes(`${target.muscle}.${head}`) && <small>Profondo, non si vede nella figura</small>}
                </span>
                <LevelPicker label={headName} value={current} onChange={(level) => onChange(setLevel(target, head, level === current ? null : level))} />
              </div>
            )
          })}
        </section>
      )}
      <button
        type="button"
        className="text-button"
        onClick={() => {
          onRemove(target.muscle)
          goBack()
        }}
      >
        Togli dall’esercizio
      </button>
    </Screen>
  )
}
