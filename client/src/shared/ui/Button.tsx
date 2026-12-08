import type { ComponentProps } from 'react'
import { Link } from 'react-router'
import type { LinkProps } from 'react-router'
import styles from './ui.module.scss'

type Variant = 'primary' | 'secondary'

export function Button({ variant = 'secondary', type = 'button', ...props }:
  ComponentProps<'button'> & { variant?: Variant }) {
  const { className, ...buttonProps } = props
  const classes = [styles.button, styles[variant], className].filter(Boolean).join(' ')
  return <button type={type} className={classes} {...buttonProps} />
}

export function ButtonLink({ variant = 'secondary', className, ...props }:
  LinkProps & { variant?: Variant }) {
  const classes = [styles.button, styles[variant], className].filter(Boolean).join(' ')
  return <Link className={classes} {...props} />
}
