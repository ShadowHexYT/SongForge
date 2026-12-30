import type { ReactNode } from 'react'
import { LogoMark } from './Logo'
import { cx } from './ui'

/** A friendly "nothing here yet" panel with one clear next step. */
export function EmptyState({ title, body, actions, compact, className }: { title: string; body?: ReactNode; actions?: ReactNode; compact?: boolean; className?: string }) {
  return (
    <div className={cx('flex flex-col items-center justify-center gap-3 text-center', compact ? 'py-10' : 'py-16', className)}>
      <LogoMark size={compact ? 60 : 84} />
      <div>
        <h2 className={cx('font-semibold', compact ? 'text-base' : 'text-lg')}>{title}</h2>
        {body && <p className="mx-auto mt-1 max-w-sm text-sm text-ink-400">{body}</p>}
      </div>
      {actions && <div className="mt-1 flex flex-wrap justify-center gap-2">{actions}</div>}
    </div>
  )
}
