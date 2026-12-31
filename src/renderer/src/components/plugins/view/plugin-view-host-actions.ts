import type { Tab } from '../../../../../shared/workspace-layout/tab-groups/tab-types'
import type {
  PluginViewReply,
  PluginViewRequest,
  PluginViewWslHost
} from '../../../../../shared/plugins/view/plugin-view-protocol'
import { detectLanguage } from '../../../../../shared/editor-language/editor-language-detect'
import { dispatchAppCommand } from '@/lib/app-commands/app-command-dispatch'
import { openBotHome, readBots, readBotsEnabled } from '@/lib/bot-catalog'
import { findBotByWorkspace } from '@/lib/bots/workspaces/bot-workspace'
import {
  activateAndRevealFolderWorkspaceWithOutcome,
  activateAndRevealWorktree
} from '@/lib/workspace/activation/worktree-activation'
import { useAppStore } from '@/store'
import { runAsAutomaticWorkspaceOpen } from '@/lib/workspace/activation/automatic-workspace-open'
import { afterPendingEntityTabs } from '@/runtime/workspace-layout/intents/layout-owner-pending-tabs'
import {
  folderWorkspaceKey,
  parseWorkspaceKey
} from '../../../../../shared/workspace/identity/workspace-scope'
import { resolvePluginHostWorkspace, type PluginHostWorkspace } from './plugin-view-host-workspace'
import type { ExecutionHostId } from '#shared/execution-host/execution-host'

/** A plugin worker's `editor.open` and `commands.run`, run in this window. */

const fail = (requestId: string, code: string, message: string): PluginViewReply => ({
  requestId,
  ok: false,
  code,
  message
})

/** The workspace path and a relative one joined with the workspace's own separator. */
function workspaceFilePath(worktreePath: string, relativePath: string): string {
  const separator = worktreePath.includes('\\') && !worktreePath.includes('/') ? '\\' : '/'
  const parts = relativePath.split(/[\\/]/).filter((part) => part !== '' && part !== '.')
  return [worktreePath.replace(/[\\/]+$/, ''), ...parts].join(separator)
}

/** A plugin's open on another server is not the user's own act, so it never wakes that server. */
function openOnServer<T>(serverHostId: ExecutionHostId | undefined, open: () => T): T {
  return serverHostId ? runAsAutomaticWorkspaceOpen(open) : open()
}

export async function pluginEditorOpened(worktreeId: string, fileId: string): Promise<boolean> {
  await new Promise<void>((resolve) => afterPendingEntityTabs(worktreeId, fileId, resolve))
  const tabs = useAppStore.getState().unifiedTabsByWorktree[worktreeId]
  return tabs?.some((tab) => tab.entityId === fileId) ?? false
}

type PluginHostWorkspaceResolution = ReturnType<typeof resolvePluginHostWorkspace>

/** The workspace a plugin id names, waiting briefly for the store to catch up with a catalog refresh. */
async function waitForPluginHostWorkspace(
  workspaceId: string,
  wslHosts: readonly PluginViewWslHost[] | null
): Promise<PluginHostWorkspaceResolution> {
  let result = resolvePluginHostWorkspace(workspaceId, wslHosts)
  for (
    let attempt = 0;
    attempt < 25 && 'code' in result && result.code === 'workspace_not_found';
    attempt += 1
  ) {
    await new Promise((resolve) => setTimeout(resolve, 120))
    result = resolvePluginHostWorkspace(workspaceId, wslHosts)
  }
  return result
}

/** Start a fresh native-chat thread in a plugin-named workspace and reveal it in the sidebar. */
async function startPluginChatThread(
  requestId: string,
  workspace: PluginHostWorkspace,
  prompt?: string
): Promise<PluginViewReply> {
  useAppStore.getState().setSidebarOpen(true)
  const { startThread } = await import('@/components/sidebar/threads/start-thread')
  const trimmed = prompt?.trim()
  const started = await startThread({ id: workspace.id, hostId: workspace.hostId }, () => false, {
    launch: {
      // Plugin-created worktree sessions are always native chats, never a bare terminal.
      requestedSurface: 'chat',
      ...(trimmed ? { prompt: trimmed, promptDelivery: 'auto-submit' } : {})
    }
  }).catch((error: unknown) =>
    fail(
      requestId,
      'action_failed',
      error instanceof Error ? error.message : 'SevMind could not start a new chat.'
    )
  )
  if (typeof started !== 'boolean') {
    return started
  }
  if (!started) {
    return fail(requestId, 'action_failed', 'Orca could not start a new chat in that workspace.')
  }
  useAppStore.getState().revealWorktreeInSidebar(workspace.id, {
    executionHostId: workspace.hostId,
    unfoldSection: true,
    highlight: true
  })
  return { requestId, ok: true }
}

/** The workspace's most recently used native-chat tab, ignoring terminal/editor tabs. */
function mostRecentChatTab(worktreeId: string): Tab | null {
  const tabs = useAppStore.getState().unifiedTabsByWorktree[worktreeId] ?? []
  const chats = tabs.filter((tab) => tab.contentType === 'agent-session')
  if (chats.length === 0) {
    return null
  }
  return chats.reduce((newest, tab) =>
    (tab.lastFocusedAt ?? tab.createdAt) > (newest.lastFocusedAt ?? newest.createdAt) ? tab : newest
  )
}

/** `workspace.openExternalWorktree` mode `open`: show the worktree and open its chat session. */
export function revealPluginHostWorktree(
  request: Extract<PluginViewRequest, { kind: 'reveal-worktree' }>
): Promise<PluginViewReply> | PluginViewReply {
  return (async () => {
    const workspace = await waitForPluginHostWorkspace(request.worktreeId, request.wslHosts)
    if ('code' in workspace) {
      return fail(request.requestId, workspace.code, workspace.message)
    }
    const chatTab = mostRecentChatTab(workspace.id)
    // No chat yet (a fresh git-panel worktree, or only a previously seeded terminal): start a
    // native chat instead of landing on a terminal session.
    if (!chatTab) {
      return await startPluginChatThread(request.requestId, workspace)
    }
    const store = useAppStore.getState()
    store.setSidebarOpen(true)
    const activated = openOnServer(workspace.serverHostId, () =>
      activateAndRevealWorktree(workspace.id, {
        showWorkspaceList: true,
        revealInSidebar: true,
        ...(workspace.serverHostId ? { executionHostId: workspace.serverHostId } : {})
      })
    )
    if (activated === false) {
      return fail(request.requestId, 'action_failed', 'Orca cannot open that workspace.')
    }
    const { activateStructuredAgentSessionTab } =
      await import('@/lib/agent-session/structured-agent-session-tab-activation')
    activateStructuredAgentSessionTab({ worktreeId: workspace.id, tabId: chatTab.id })
    useAppStore.getState().revealWorktreeInSidebar(workspace.id, {
      executionHostId: workspace.hostId,
      unfoldSection: true,
      highlight: true
    })
    useAppStore.getState().leaveStartPage()
    return { requestId: request.requestId, ok: true }
  })()
}

/** `workspace.openExternalWorktree` mode `new-thread`: start a fresh chat in the worktree. */
export function startNewThreadInPluginWorkspace(
  request: Extract<PluginViewRequest, { kind: 'start-new-thread' }>
): Promise<PluginViewReply> | PluginViewReply {
  return (async () => {
    const workspace = await waitForPluginHostWorkspace(request.worktreeId, request.wslHosts)
    if ('code' in workspace) {
      return fail(request.requestId, workspace.code, workspace.message)
    }
    return await startPluginChatThread(request.requestId, workspace, request.prompt)
  })()
}

export async function openWorkspaceFile(
  request: Extract<PluginViewRequest, { kind: 'open-file' }>
): Promise<PluginViewReply> {
  const { requestId, worktreeId, relativePath } = request
  const workspace = resolvePluginHostWorkspace(worktreeId, request.wslHosts)
  if ('code' in workspace) {
    return fail(requestId, workspace.code, workspace.message)
  }
  const { serverHostId } = workspace
  const filePath = workspaceFilePath(workspace.root, relativePath)
  const fileId = await openOnServer(serverHostId, () =>
    useAppStore.getState().openFile(
      {
        filePath,
        relativePath: relativePath.split(/[\\/]/).filter(Boolean).join('/'),
        worktreeId: workspace.id,
        language: detectLanguage(filePath),
        mode: 'edit'
      },
      { preview: false, ...(serverHostId ? { executionHostId: serverHostId } : {}) }
    )
  )
  return fileId && (await pluginEditorOpened(workspace.id, fileId))
    ? { requestId, ok: true }
    : fail(requestId, 'editor_unavailable', 'The editor did not open.')
}

/** `workspace.open` of a folder workspace: the runtime activates Git worktrees only. */
export function openFolderWorkspace(
  request: Extract<PluginViewRequest, { kind: 'open-folder-workspace' }>
): PluginViewReply {
  const { requestId, folderWorkspaceId } = request
  const workspace = resolvePluginHostWorkspace(
    folderWorkspaceKey(folderWorkspaceId),
    request.wslHosts
  )
  if ('code' in workspace) {
    return fail(requestId, workspace.code, workspace.message)
  }
  return showFolderWorkspace(requestId, folderWorkspaceId, workspace)
}

function showFolderWorkspace(
  requestId: string,
  folderWorkspaceId: string,
  { hostId, serverHostId }: PluginHostWorkspace
): PluginViewReply {
  // A bot's Home opens as the bot's page, whose Home chat is its surface, never a seeded terminal.
  const bot = readBotsEnabled()
    ? findBotByWorkspace(readBots(), folderWorkspaceKey(folderWorkspaceId), hostId)
    : null
  if (bot) {
    return openOnServer(serverHostId, () => openBotHome(bot))
      ? { requestId, ok: true }
      : fail(requestId, 'action_failed', `Orca cannot open that agent's Home.`)
  }
  // Why: the sidebar's entry point, so the folder joins back/forward history like a click does.
  const outcome = openOnServer(serverHostId, () =>
    activateAndRevealFolderWorkspaceWithOutcome(
      folderWorkspaceId,
      serverHostId ? { executionHostId: serverHostId } : undefined
    )
  )
  if ('refused' in outcome) {
    return outcome.refused.reason === 'path-blocked'
      ? fail(requestId, 'action_failed', `Orca cannot open that folder's path.`)
      : fail(requestId, 'workspace_not_found', `This window does not list that folder.`)
  }
  if (serverHostId) {
    useAppStore.getState().leaveStartPage()
  }
  return { requestId, ok: true }
}

/** `workspace.open` of a WSL host's workspace, which the runtime does not list. */
export function openWslHostWorkspace(
  request: Extract<PluginViewRequest, { kind: 'open-wsl-host-workspace' }>
): PluginViewReply {
  const { requestId, workspaceId } = request
  const workspace = resolvePluginHostWorkspace(workspaceId, request.wslHosts)
  if ('code' in workspace) {
    return fail(requestId, workspace.code, workspace.message)
  }
  const { id, serverHostId } = workspace
  const scope = parseWorkspaceKey(id)
  if (scope?.type === 'folder') {
    return showFolderWorkspace(requestId, scope.folderWorkspaceId, workspace)
  }
  const activated = openOnServer(serverHostId, () =>
    activateAndRevealWorktree(id, {
      showWorkspaceList: true,
      revealInSidebar: false,
      ...(serverHostId ? { executionHostId: serverHostId } : {})
    })
  )
  if (activated === false) {
    return fail(requestId, 'action_failed', 'Orca cannot open that workspace.')
  }
  useAppStore.getState().leaveStartPage()
  return { requestId, ok: true }
}

// Rule: the raw built-in handler, never a wrapper that runs a plugin's replacement first, or a
// replacement that calls commands.run for Orca's own version would call itself.
export function runBuiltInAction(
  request: Extract<PluginViewRequest, { kind: 'run-action' }>
): PluginViewReply {
  return dispatchAppCommand(request.action, 'plugin-host')
    ? { requestId: request.requestId, ok: true }
    : fail(request.requestId, 'action_unavailable', `${request.action} cannot run in this view.`)
}
