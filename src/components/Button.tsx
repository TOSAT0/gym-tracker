import type { ButtonHTMLAttributes } from 'react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' }

export function Button({ variant = 'primary', type = 'button', ...rest }: Props) {
  return <button {...rest} type={type} className={`button button-${variant}`} />
}
