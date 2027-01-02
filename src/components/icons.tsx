import { SYMBOLS, type SymbolName } from './symbols'

type Props = { filled?: boolean }

function Icon({ symbol, filled }: Props & { symbol: SymbolName }) {
  const { outline, fill = outline } = SYMBOLS[symbol]
  return (
    <svg aria-hidden="true" width="24" height="24" viewBox="0 -960 960 960" fill="currentColor">
      <path d={filled ? fill : outline} />
    </svg>
  )
}

export const ClockIcon = () => <Icon symbol="clock" />
export const ListIcon = ({ filled }: Props) => <Icon symbol="list" filled={filled} />
export const MachineIcon = ({ filled }: Props) => <Icon symbol="machine" filled={filled} />
export const HistoryIcon = ({ filled }: Props) => <Icon symbol="history" filled={filled} />
export const BodyIcon = ({ filled }: Props) => <Icon symbol="body" filled={filled} />
export const BackIcon = () => <Icon symbol="back" />
export const PreviousIcon = () => <Icon symbol="previous" />
export const NextIcon = () => <Icon symbol="next" />
export const DragIcon = () => <Icon symbol="drag" />
export const SettingsIcon = () => <Icon symbol="settings" />
export const PlusIcon = () => <Icon symbol="plus" />
export const SearchIcon = () => <Icon symbol="search" />
export const CheckIcon = () => <Icon symbol="check" />
export const PlayIcon = () => <Icon symbol="play" />
export const PauseIcon = () => <Icon symbol="pause" />
export const StopIcon = () => <Icon symbol="stop" />
export const CloseIcon = () => <Icon symbol="close" />
export const PaletteIcon = () => <Icon symbol="palette" />
export const TimerIcon = () => <Icon symbol="timer" />
export const CloudIcon = () => <Icon symbol="cloud" />
