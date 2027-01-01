import { Link } from 'react-router'
import { NextIcon } from '../components/icons'
import { Screen } from '../components/Screen'
import { useGoBack } from '../lib/navigation'

const GROUPS = [
  {
    title: 'Un macchinario',
    choices: [{ to: '/macchinari/nuovo', title: 'Nuovo macchinario', text: 'Nome, marca e come si carica. Gli esercizi li aggiungi dopo' }],
  },
  {
    title: 'Un esercizio',
    choices: [
      { to: '/esercizi/nuovo/macchinario', title: 'Con un macchinario', text: 'Scegli tra quelli che hai già salvato' },
      { to: '/esercizi/nuovo/pesi', title: 'Con i pesi', text: 'Manubri, bilanciere o altro' },
      { to: '/esercizi/nuovo/corpo-libero', title: 'A corpo libero', text: 'Senza attrezzi, come il plank' },
      { to: '/esercizi/nuovo/cardio', title: 'Cardio', text: 'Senza un macchinario salvato, come la corsa all’aperto' },
    ],
  },
]

export function AddPage() {
  const goBack = useGoBack('/esercizi')
  return (
    <Screen title="Cosa vuoi aggiungere?" onBack={() => goBack()}>
      {GROUPS.map(({ title: group, choices }) => (
        <section key={group} className="group">
          <h2>{group}</h2>
          <ul className="cards">
            {choices.map(({ to, title, text }) => (
              <li key={to}>
                <Link className="row" to={to} state={{ stepsToExit: 2 }}>
                  <span className="row-text">
                    <strong>{title}</strong>
                    <span>{text}</span>
                  </span>
                  <NextIcon />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Screen>
  )
}
