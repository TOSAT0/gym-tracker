import { Link } from 'react-router'
import { BackupSection } from '../components/BackupSection'
import { NextIcon } from '../components/icons'
import { Screen } from '../components/Screen'
import { useGoBack } from '../lib/navigation'
import { useOnlineCopy } from '../lib/onlineCopy'
import { copyStatus } from '../lib/onlineCopyText'

export function DataPage() {
  const goBack = useGoBack('/settings')
  const copy = useOnlineCopy()
  return (
    <Screen title="Data and backups" onBack={() => goBack()}>
      <section className="group">
        <h2>Online copy</h2>
        <ul className="cards">
          <li>
            <Link className="row" to="/settings/online-copy">
              <span className="row-text">
                <strong>{copyStatus(copy)}</strong>
                <span>{copy.linked ? 'Your data is copied automatically' : 'To get everything back if you change or lose your phone'}</span>
              </span>
              <NextIcon />
            </Link>
          </li>
        </ul>
      </section>
      <BackupSection />
    </Screen>
  )
}
