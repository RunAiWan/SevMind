import { basename } from 'node:path'
import { z } from 'zod'
import { lazyZodSchema } from '#shared/schema/lazy-zod-schema'
import { normalizeRuntimePathForComparison } from '#shared/file-access/cross-platform-path'
import { composeWorktreeId } from '#shared/worktree/id'
import { mergeExternalWorktreeInboxPaths } from '#shared/worktree/visibility/external-worktree-inbox'
import { PLUGIN_HOST_API } from '#shared/plugins/workers/plugin-host-api'
import {
  bind,
  type BoundPluginHostMethod,
  type PluginHostMethodContext
} from './plugin-host-method-bind'
import { PluginHostCallError } from './plugin-host-call-scope'
import {
  pluginHostEffect as effect,
  pluginHostRpc as rpc,
  pluginWorkspaceSelector
} from './plugin-host-runtime-call'
import { resolvePluginProject } from './plugin-host-project-target'
import { listPluginWorkspaces } from './plugin-host-workspace-list'

const repoShowAnswer = lazyZodSchema(() =>
  z.object({
    repo: z.object({
      id: z.string(),
      path: z.string().optional(),
      displayName: z.string().optional(),
      importedExternalWorktreePaths: z.array(z.string()).optional()
    })
  })
)

const worktreeShowAnswer = lazyZodSchema(() =>
  z.object({
    worktree: z.object({
      path: z.string(),
      branch: z.string().nullable().optional(),
      isMainWorktree: z.boolean().optional(),
      displayName: z.string().optional(),
      displayNameMode: z.enum(['fixed', 'automatic']).optional()
    })
  })
)

/** Same label AGY HARNESS gives a worktree project: `🌿 <folder> (<branch>) · <repo>` (⚡ for conflicts). */
function agyWorktreeLabel(args: {
  folderName: string
  branch: string
  repoName: string
  conflict: boolean
}): string {
  const prefix = args.conflict ? '⚡' : '🌿'
  const branch = args.branch.replace(/^refs\/heads\//, '').trim()
  const core =
    branch && branch !== args.folderName
      ? `${args.folderName} (${branch})`
      : branch || args.folderName
  const repoName = args.repoName.trim()
  return repoName && !core.includes(repoName)
    ? `${prefix} ${core} · ${repoName}`
    : `${prefix} ${core}`
}

const WORKTREE_LOOKUP_ATTEMPTS = 20
const WORKTREE_LOOKUP_DELAY_MS = 150

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** The id `workspace.list` gives the worktree at `worktreePath`, falling back to its raw id. */
async function findWorkspaceId(
  ctx: PluginHostMethodContext,
  projectId: string,
  worktreePath: string
): Promise<string> {
  const wanted = normalizeRuntimePathForComparison(worktreePath)
  for (let attempt = 0; attempt < WORKTREE_LOOKUP_ATTEMPTS; attempt += 1) {
    try {
      const listing = await listPluginWorkspaces(
        rpc(ctx.services),
        false,
        ctx.services.runtimeRpc ?? ctx.services
      )
      const row = listing.workspaces.find(
        (workspace) => normalizeRuntimePathForComparison(workspace.path) === wanted
      )
      if (row) {
        return row.id
      }
    } catch {
      // The catalog may still be refreshing; try again shortly.
    }
    if (attempt < WORKTREE_LOOKUP_ATTEMPTS - 1) {
      await sleep(WORKTREE_LOOKUP_DELAY_MS)
    }
  }
  return composeWorktreeId(projectId, worktreePath)
}

export const PLUGIN_EXTERNAL_WORKTREE_HANDLERS = {
  'workspace.openExternalWorktree': bind(
    PLUGIN_HOST_API['workspace.openExternalWorktree'],
    async (params, ctx) => {
      const project = await resolvePluginProject(
        rpc(ctx.services),
        params.projectId,
        params.hostId,
        'pass the hostId project.list gives'
      )
      if (project.kind === 'folder') {
        throw new PluginHostCallError('invalid_params', 'that project is not a Git repository')
      }
      const shown = repoShowAnswer.parse(
        await rpc(ctx.services)('repo.show', {
          repo: `id:${project.id}`,
          repoHostId: project.ownerHostId
        })
      )
      const existing = shown.repo.importedExternalWorktreePaths ?? []
      const wanted = normalizeRuntimePathForComparison(params.worktreePath)
      const isMainRepoPath = Boolean(
        shown.repo.path && wanted === normalizeRuntimePathForComparison(shown.repo.path)
      )
      const alreadyImported =
        isMainRepoPath ||
        existing.some((entry) => normalizeRuntimePathForComparison(entry) === wanted)
      if (!alreadyImported) {
        const merged = mergeExternalWorktreeInboxPaths(existing, [params.worktreePath])
        await effect(ctx, 'repo.update', {
          repo: `id:${project.id}`,
          repoHostId: project.ownerHostId,
          updates: {
            importedExternalWorktreePaths: merged,
            importedExternalWorktreePathsBase: existing
          }
        })
      }
      const workspaceId = await findWorkspaceId(ctx, project.id, params.worktreePath)
      // Name the imported worktree like AGY HARNESS: `🌿 <folder> (<branch>) · <repo>`.
      try {
        const shownWorktree = worktreeShowAnswer.parse(
          await rpc(ctx.services)('worktree.show', {
            worktree: pluginWorkspaceSelector(workspaceId),
            hostId: project.ownerHostId
          })
        ).worktree
        if (!shownWorktree.isMainWorktree) {
          const current = shownWorktree.displayName?.trim() || ''
          if (!/^(?:🌿|⚡)/.test(current)) {
            const folderName = basename(shownWorktree.path)
            const label = agyWorktreeLabel({
              folderName,
              branch: shownWorktree.branch ?? '',
              repoName: shown.repo.displayName ?? '',
              conflict: params.conflict === true || folderName.startsWith('resolve-')
            })
            if (label !== current) {
              await effect(ctx, 'worktree.set', {
                worktree: pluginWorkspaceSelector(workspaceId),
                displayName: label.slice(0, 512)
              })
            }
          }
        }
      } catch (error: unknown) {
        if (ctx.services.renderer) {
          ctx.scope.log?.(`could not label external worktree: ${String(error)}`)
        }
      }
      const mode = params.mode ?? 'open'
      const actions = ctx.services.renderer ?? null
      if (mode === 'new-thread') {
        if (!actions) {
          throw new PluginHostCallError('unavailable', 'only the Orca desktop app can do this')
        }
        await actions.startNewThread(workspaceId, params.prompt, null)
      } else if (actions) {
        await actions.revealWorktree(workspaceId, null)
      } else {
        await effect(ctx, 'worktree.activate', { worktree: pluginWorkspaceSelector(workspaceId) })
      }
      return { workspaceId, imported: !alreadyImported }
    }
  )
} satisfies Record<string, BoundPluginHostMethod>
