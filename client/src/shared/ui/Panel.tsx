import type { ComponentProps } from 'react'
import styles from './ui.module.scss'

export default function Panel({ className, ...props }: ComponentProps<'section'>) {
  return <section className={[styles.panel, className].filter(Boolean).join(' ')} {...props} />
}
