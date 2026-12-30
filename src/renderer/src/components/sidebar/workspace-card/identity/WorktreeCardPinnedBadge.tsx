import { Pin } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'

/** Compact pin indicator shown on sessions pinned inside their own project section. */
export function WorktreeCardPinnedBadge({
  isPinned
}: {
  isPinned: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  if (!isPinned) {
    return null
  }
  const label = t('auto.components.sidebar.worktree.list.groups.4aeefc5996', 'Pinned')
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      data-worktree-card-pinned-indicator=""
      className="inline-flex size-4 shrink-0 items-center justify-center text-amber-500/90 dark:text-amber-400/90"
    >
      <Pin className="size-3" aria-hidden="true" />
    </span>
  )
}
