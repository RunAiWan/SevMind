import type { CommandSpec } from '../discovery/command-spec'
import { CLI_GLOBAL_FLAGS as GLOBAL_FLAGS } from '#shared/cli/cli-argument-boundary'

// Separate from `sevmind account` (agent accounts): this is the host's own SevMind account.
export const AUTH_COMMAND_SPECS: CommandSpec[] = [
  {
    path: ['auth', 'login'],
    summary: "Sign this host's SevMind in to your SevMind account",
    usage: 'sevmind auth login [--org <id|name>] [--switch] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'org', 'switch'],
    notes: [
      'Prints a link to open in any browser, and a code. Sign in there, check the page shows the same code, and approve; nothing is pasted back.',
      'The running SevMind on this host keeps the sign-in; this command never writes it. Start SevMind on this host first.',
      '--switch replaces an account that is already signed in. --org picks the organization when you belong to more than one.'
    ],
    examples: ['sevmind auth login', 'sevmind auth login --org Acme', 'sevmind auth login --switch']
  },
  {
    path: ['auth', 'status'],
    summary: "Show which SevMind account this host's SevMind is signed in to",
    usage: 'sevmind auth status [--json]',
    allowedFlags: [...GLOBAL_FLAGS],
    notes: ['Exits 0 when signed in and 1 otherwise.'],
    examples: ['sevmind auth status']
  },
  {
    path: ['auth', 'logout'],
    summary: "Sign this host's SevMind out of its SevMind account",
    usage: 'sevmind auth logout [--json]',
    allowedFlags: [...GLOBAL_FLAGS],
    examples: ['sevmind auth logout']
  }
]
