import { Link } from 'react-router'
import { NextIcon } from '../components/icons'
import { Screen } from '../components/Screen'
import { useGoBack } from '../lib/navigation'

const GROUPS = [
  {
    title: 'A machine',
    choices: [{ to: '/machines/new', title: 'New machine', text: 'Name, brand and how it is loaded. You add its exercises afterwards' }],
  },
  {
    title: 'An exercise',
    choices: [
      { to: '/exercises/new/machine', title: 'On a machine', text: 'Choose one you have already saved' },
      { to: '/exercises/new/weights', title: 'With free weights', text: 'Dumbbells, barbell or other' },
      { to: '/exercises/new/bodyweight', title: 'Bodyweight', text: 'No equipment, like a plank' },
      { to: '/exercises/new/cardio', title: 'Cardio', text: 'Without a saved machine, like running outdoors' },
    ],
  },
]

export function AddPage() {
  const goBack = useGoBack('/exercises')
  return (
    <Screen title="What do you want to add?" onBack={() => goBack()}>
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
