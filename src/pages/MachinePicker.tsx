import { useState } from 'react'
import { Link } from 'react-router'
import { NextIcon, PlusIcon } from '../components/icons'
import { Screen } from '../components/Screen'
import { SearchField } from '../components/SearchField'
import { db } from '../data/db'
import { useGoBack } from '../lib/navigation'
import { useList } from '../lib/useData'
import { byName, matches } from '../lib/text'

/** Choice of the machine to add an exercise to. */
export function MachinePicker() {
  const goBack = useGoBack('/exercises')
  const machines = useList(db.machines)
  const [query, setQuery] = useState('')
  if (!machines) return null
  const found = machines.filter(({ brand, model, line }) => matches(query, model, brand, line)).sort(byName(({ model }) => model))
  return (
    <Screen title="Which machine?" onBack={() => goBack()}>
      <SearchField label="Search machine" value={query} onChange={setQuery} />
      {found.length === 0 && <p className="hint">No machines found.</p>}
      <ul className="cards">
        {found.map(({ id, brand, model, line }) => (
          <li key={id}>
            <Link className="row" to={`/exercises/new/machine/${id}`} state={{ stepsToExit: 3 }}>
              <span className="row-text">
                <strong>{model}</strong>
                <span>{[brand, line].filter(Boolean).join(' ')}</span>
              </span>
              <NextIcon />
            </Link>
          </li>
        ))}
      </ul>
      <Link className="button button-secondary" to="/machines/new" state={{ stepsToExit: 3 }}>
        <PlusIcon />
        New machine
      </Link>
    </Screen>
  )
}
