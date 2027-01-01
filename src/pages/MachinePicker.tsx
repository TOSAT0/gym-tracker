import { useState } from 'react'
import { Link } from 'react-router'
import { NextIcon, PlusIcon } from '../components/icons'
import { Screen } from '../components/Screen'
import { SearchField } from '../components/SearchField'
import { db } from '../data/db'
import { useGoBack } from '../lib/navigation'
import { useList } from '../lib/useData'
import { byName, matches } from '../lib/text'

/** Scelta del macchinario a cui aggiungere un esercizio. */
export function MachinePicker() {
  const goBack = useGoBack('/esercizi')
  const machines = useList(db.machines)
  const [query, setQuery] = useState('')
  if (!machines) return null
  const found = machines.filter(({ brand, model, line }) => matches(query, model, brand, line)).sort(byName(({ model }) => model))
  return (
    <Screen title="Con quale macchinario?" onBack={() => goBack()}>
      <SearchField label="Cerca macchinario" value={query} onChange={setQuery} />
      {found.length === 0 && <p className="hint">Nessun macchinario trovato.</p>}
      <ul className="cards">
        {found.map(({ id, brand, model, line }) => (
          <li key={id}>
            <Link className="row" to={`/esercizi/nuovo/macchinario/${id}`} state={{ stepsToExit: 3 }}>
              <span className="row-text">
                <strong>{model}</strong>
                <span>{[brand, line].filter(Boolean).join(' ')}</span>
              </span>
              <NextIcon />
            </Link>
          </li>
        ))}
      </ul>
      <Link className="button button-secondary" to="/macchinari/nuovo" state={{ stepsToExit: 3 }}>
        <PlusIcon />
        Nuovo macchinario
      </Link>
    </Screen>
  )
}
