import type { WorkspaceSortBy } from '../../workspace-view/workspace-row-sort'

/** Stable-partition pinned items to the top of their current section. */
export function orderPinnedFirst<T extends { isPinned?: boolean }>(worktrees: T[]): T[] {
  let hasPinned = false
  for (let i = 0; i < worktrees.length; i += 1) {
    if (worktrees[i].isPinned) {
      hasPinned = true
      break
    }
  }
  if (!hasPinned) {
    return worktrees
  }
  const pinned: T[] = []
  const unpinned: T[] = []
  for (let i = 0; i < worktrees.length; i += 1) {
    const worktree = worktrees[i]
    if (worktree.isPinned) {
      pinned.push(worktree)
    } else {
      unpinned.push(worktree)
    }
  }
  return [...pinned, ...unpinned]
}

export function orderMainWorktreeFirst<T extends { isMainWorktree?: boolean; isPinned?: boolean }>(
  worktrees: T[],
  sortBy: WorkspaceSortBy
): T[] {
  const baseOrdered =
    sortBy === 'manual'
      ? worktrees
      : (() => {
          const mainWorktrees = worktrees.filter((worktree) => worktree.isMainWorktree)
          if (mainWorktrees.length === 0) {
            return worktrees
          }
          // Keep canonical workspaces first for repo-scanned project groups despite dynamic child ranking.
          return [...mainWorktrees, ...worktrees.filter((worktree) => !worktree.isMainWorktree)]
        })()
  // Pinned sessions always stay pinned to the top of their own project section.
  return orderPinnedFirst(baseOrdered)
}
