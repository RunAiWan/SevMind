import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import { PLUGIN_HOST_ID_MAX_LENGTH } from './plugin-host-api-workspace-methods'
import { spec, WORKER_ONLY } from './plugin-host-method-spec'

/** Orca Harness: let a trusted plugin surface an external Git worktree (one created outside
 *  Orca, e.g. by git-panel) in the sidebar and open it or start a new chat there. */

const externalWorktreePromptParams = z.string().max(4096)

const openExternalWorktreeParams = lazyZodSchema(() =>
  z.strictObject({
    /** The project (repository), as `project.list` gives its id. */
    projectId: z.string().min(1).max(PLUGIN_HOST_ID_MAX_LENGTH),
    /** Absolute path of the external worktree checkout. */
    worktreePath: z.string().min(1).max(PLUGIN_HOST_ID_MAX_LENGTH),
    /** `open` reveals it in the sidebar; `new-thread` also starts a fresh chat in it. */
    mode: z.enum(['open', 'new-thread']).optional(),
    /** Optional first prompt for a new thread. */
    prompt: externalWorktreePromptParams.optional(),
    /** A conflict-resolution worktree, labelled with the ⚡ marker like git-panel does. */
    conflict: z.boolean().optional(),
    /** The project's host, as `project.list` gives it; needed only when two hosts share the id. */
    hostId: z.string().min(1).max(PLUGIN_HOST_ID_MAX_LENGTH).optional()
  })
)

const openExternalWorktreeResult = lazyZodSchema(() =>
  z.object({
    workspaceId: z.string().min(1).max(PLUGIN_HOST_ID_MAX_LENGTH),
    imported: z.boolean()
  })
)

export const PLUGIN_EXTERNAL_WORKTREE_API = {
  'workspace.openExternalWorktree': spec({
    summary:
      'Shows an external Git worktree (created outside Orca) in the sidebar under its project, and opens it or starts a new chat there. Desktop app only.',
    since: 12,
    scope: 'any-workspace',
    capability: 'workspace:write',
    mutation: true,
    surfaces: WORKER_ONLY,
    params: openExternalWorktreeParams,
    result: openExternalWorktreeResult
  })
}
