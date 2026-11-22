import type { ComponentProps, ReactNode } from 'react'
import styles from './List.module.css'

/**
 * Bordered list of rows, GitHub-settings style. Import as a namespace and compose only the parts a row needs:
 *
 *   import * as List from '../ui/List'
 *   <List.Root><List.Item><List.Avatar/><List.Body><List.Name/><List.Meta/></List.Body><List.Trailing/></List.Item></List.Root>
 */

type Children = { children: ReactNode }

export function Root({ children, ...props }: ComponentProps<'ul'>) {
  return (
    <ul className={styles.list} {...props}>
      {children}
    </ul>
  )
}

export function Item({ children }: Children) {
  return <li className={styles.row}>{children}</li>
}

/** Round leading icon. Decorative: hidden from assistive tech. */
export function Avatar({ children }: Children) {
  return (
    <span className={styles.avatar} aria-hidden="true">
      {children}
    </span>
  )
}

export function Body({ children }: Children) {
  return <div className={styles.body}>{children}</div>
}

export function Title({ children }: Children) {
  return <div className={styles.title}>{children}</div>
}

export function Name({ children }: Children) {
  return <span className={styles.name}>{children}</span>
}

export function Meta({ children }: Children) {
  return <div className={styles.meta}>{children}</div>
}

/** Monospaced fragment inside `List.Meta` (IDs, card numbers). */
export function Code({ children, title }: Children & { title?: string }) {
  return (
    <span className={styles.id} title={title}>
      {children}
    </span>
  )
}

export function Trailing({ children }: Children) {
  return <div className={styles.trailing}>{children}</div>
}

export function Amount({ children }: Children) {
  return <span className={styles.amount}>{children}</span>
}

export function Muted({ children }: Children) {
  return <span className={styles.muted}>{children}</span>
}
