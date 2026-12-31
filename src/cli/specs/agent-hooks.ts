import type { CommandSpec } from '../discovery/command-spec'
import { CLI_GLOBAL_FLAGS as GLOBAL_FLAGS } from '#shared/cli/cli-argument-boundary'
import { LOCAL_COMMAND_FLAGS } from '../arguments/args'

export const AGENT_HOOK_COMMAND_SPECS: CommandSpec[] = [
  {
    path: ['agent', 'hooks', 'prepare-codex'],
    summary: "Prepare a WSL pane's SevMind-managed Codex home before a shell launch",
    usage: 'sevmind agent hooks prepare-codex',
    allowedFlags: [...LOCAL_COMMAND_FLAGS]
  },
  {
    path: ['agent', 'hooks', 'status'],
    summary: 'Show whether SevMind-managed agent status hooks are enabled locally and on SSH hosts',
    usage: 'sevmind agent hooks status [--environment <name>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS],
    examples: [
      'sevmind agent hooks status',
      'sevmind agent hooks status --environment my-ssh-host',
      'sevmind agent hooks status --json'
    ]
  },
  {
    path: ['agent', 'hooks', 'off'],
    summary: 'Disable SevMind-managed agent status hooks and remove local hook entries',
    usage: 'sevmind agent hooks off [--json]',
    allowedFlags: [...LOCAL_COMMAND_FLAGS],
    examples: ['sevmind agent hooks off']
  },
  {
    path: ['agent', 'hooks', 'on'],
    summary: 'Enable SevMind-managed agent status hooks',
    usage: 'sevmind agent hooks on [--json]',
    allowedFlags: [...LOCAL_COMMAND_FLAGS],
    examples: ['sevmind agent hooks on']
  }
]
