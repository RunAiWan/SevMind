import type { ExecutionHostId } from '#shared/execution-host/execution-host'
import type { GlobalSettings } from '#shared/settings/global-settings-types'
import type { WorktreeVisibilityDefaults, Repo } from '#shared/repository/repo-types'
import type { DetectedWorktreeListResult, Worktree } from '#shared/worktree/types'
import type { NewExternalWorktreesInboxCandidate } from '#shared/sidebar-list/row-types'

/**
 * SevMind customization: external worktree detection inbox is disabled.
 * Never surface "hidden worktrees" inbox notices in the sidebar.
 */
export function buildNewExternalWorktreesInboxCandidates(_args: {
  repos: readonly Repo[]
  allRepos: readonly Repo[]
  visibleWorktrees?: readonly Worktree[]
  detectedWorktreesByRepo: Readonly<Record<string, DetectedWorktreeListResult | undefined>>
  filterRepoIds?: readonly string[]
  settings?: Pick<GlobalSettings, 'worktreeVisibilityDefaults'> | null
  visibilityDefaultsByHost?: Partial<Record<ExecutionHostId, WorktreeVisibilityDefaults | null>>
}): Map<string, NewExternalWorktreesInboxCandidate> {
  return new Map()
}
