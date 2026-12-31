import type { CommandSpec } from '../discovery/command-spec'
import { CLI_GLOBAL_FLAGS as GLOBAL_FLAGS } from '../../shared/cli/cli-argument-boundary'
import { withBrowserPageTarget } from './browser-page-target'
import { BROWSER_EXTENSION_SPECS } from './browser-extension'
import { BROWSER_COOKIE_IMPORT_SPECS } from './browser-cookie-import'

export const BROWSER_ADVANCED_COMMAND_SPECS: CommandSpec[] = withBrowserPageTarget([
  ...BROWSER_EXTENSION_SPECS,
  {
    path: ['browser', 'cookie', 'get'],
    retiredPaths: [['cookie', 'get']],
    summary: 'Get cookies for the active tab (optionally filter by URL)',
    usage: 'sevmind browser cookie get [--url <url>] [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'url', 'worktree']
  },
  {
    path: ['browser', 'cookie', 'set'],
    retiredPaths: [['cookie', 'set']],
    summary: 'Set a cookie',
    usage:
      'sevmind browser cookie set --name <n> --value <v> [--domain <d>] [--path <p>] [--secure] [--httpOnly] [--sameSite <s>] [--expires <epoch>] [--worktree <selector>] [--json]',
    allowedFlags: [
      ...GLOBAL_FLAGS,
      'name',
      'value',
      'domain',
      'path',
      'secure',
      'httpOnly',
      'sameSite',
      'expires',
      'worktree'
    ],
    booleanFlags: ['secure', 'httpOnly']
  },
  {
    path: ['browser', 'cookie', 'delete'],
    retiredPaths: [['cookie', 'delete']],
    destructive: true,
    summary: 'Delete a cookie by name',
    usage:
      'sevmind browser cookie delete --name <n> [--domain <d>] [--url <u>] [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'name', 'domain', 'url', 'worktree']
  },
  ...BROWSER_COOKIE_IMPORT_SPECS,
  {
    path: ['browser', 'viewport'],
    retiredPaths: [['viewport']],
    summary: 'Set browser viewport size; it holds across loads and pane resizes until --reset',
    usage:
      'sevmind browser viewport (--width <w> --height <h> [--scale <n>] [--mobile] | --reset) [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'width', 'height', 'scale', 'mobile', 'reset', 'worktree'],
    booleanFlags: ['reset']
  },
  {
    path: ['browser', 'geolocation'],
    retiredPaths: [['geolocation']],
    summary: 'Override browser geolocation',
    usage:
      'sevmind browser geolocation --latitude <lat> --longitude <lon> [--accuracy <n>] [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'latitude', 'longitude', 'accuracy', 'worktree']
  },
  {
    path: ['browser', 'intercept', 'enable'],
    retiredPaths: [['intercept', 'enable']],
    summary: 'Enable request interception (pause matching requests)',
    usage:
      'sevmind browser intercept enable [--patterns <glob,...>] [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'patterns', 'worktree']
  },
  {
    path: ['browser', 'intercept', 'disable'],
    retiredPaths: [['intercept', 'disable']],
    summary: 'Disable request interception',
    usage: 'sevmind browser intercept disable [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'worktree']
  },
  {
    path: ['browser', 'intercept', 'list'],
    retiredPaths: [['intercept', 'list']],
    summary: 'List paused (intercepted) requests',
    usage: 'sevmind browser intercept list [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'worktree']
  },
  {
    path: ['browser', 'capture', 'start'],
    retiredPaths: [['capture', 'start']],
    summary: 'Start capturing console and network events',
    usage: 'sevmind browser capture start [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'worktree']
  },
  {
    path: ['browser', 'capture', 'stop'],
    retiredPaths: [['capture', 'stop']],
    summary: 'Stop capturing console and network events',
    usage: 'sevmind browser capture stop [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'worktree']
  },
  {
    path: ['browser', 'console'],
    retiredPaths: [['console']],
    summary: 'Show captured console log entries',
    usage: 'sevmind browser console [--limit <n>] [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'limit', 'worktree']
  },
  {
    path: ['browser', 'network'],
    retiredPaths: [['network']],
    summary: 'Show captured network requests',
    usage: 'sevmind browser network [--limit <n>] [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'limit', 'worktree']
  },
  {
    path: ['browser', 'dblclick'],
    retiredPaths: [['dblclick']],
    summary: 'Double-click element by ref or CSS/XPath selector',
    usage:
      'sevmind browser dblclick (--element <ref|selector> | --selector <css|xpath>) [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'element', 'selector', 'worktree']
  },
  {
    path: ['browser', 'forward'],
    retiredPaths: [['forward']],
    summary: 'Navigate forward in browser history',
    usage: 'sevmind browser forward [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'worktree']
  },
  {
    path: ['browser', 'scrollintoview'],
    retiredPaths: [['scrollintoview']],
    summary: 'Scroll element into view',
    usage:
      'sevmind browser scrollintoview (--element <ref|selector> | --selector <css|xpath>) [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'element', 'selector', 'worktree']
  },
  {
    path: ['browser', 'get'],
    retiredPaths: [['get']],
    summary: 'Get element property (text, html, value, url, title, count, box)',
    usage:
      'sevmind browser get --what <property> [--element <ref|selector> | --selector <css|xpath>] [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'what', 'element', 'selector', 'worktree']
  },
  {
    path: ['browser', 'is'],
    retiredPaths: [['is']],
    summary: 'Check element state (visible, enabled, checked)',
    usage:
      'sevmind browser is --what <state> (--element <ref|selector> | --selector <css|xpath>) [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'what', 'element', 'selector', 'worktree']
  },
  {
    path: ['browser', 'inserttext'],
    retiredPaths: [['inserttext']],
    summary: 'Insert text without key events',
    usage: 'sevmind browser inserttext --text <text> [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'text', 'worktree']
  },
  {
    path: ['browser', 'find'],
    retiredPaths: [['find']],
    summary: 'Find element by semantic locator and perform action',
    usage:
      'sevmind browser find --locator <type> --value <text> --action <action> [--text <text>] [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'locator', 'value', 'action', 'text', 'worktree']
  },
  {
    path: ['browser', 'set', 'device'],
    retiredPaths: [['set', 'device']],
    summary: 'Emulate a device',
    usage: 'sevmind browser set device --name <device> [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'name', 'worktree']
  },
  {
    path: ['browser', 'set', 'offline'],
    retiredPaths: [['set', 'offline']],
    summary: 'Toggle offline mode',
    usage: 'sevmind browser set offline [--state <on|off>] [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'state', 'worktree'],
    notes: [
      'If Chromium stays open after an orcad crash, run sevmind browser set offline --state off to reconnect or use --state on to keep it offline.'
    ]
  },
  {
    path: ['browser', 'set', 'headers'],
    retiredPaths: [['set', 'headers']],
    summary: 'Set extra HTTP headers',
    usage: 'sevmind browser set headers --headers <json> [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'headers', 'worktree']
  },
  {
    path: ['browser', 'set', 'credentials'],
    retiredPaths: [['set', 'credentials']],
    summary: 'Set HTTP auth credentials',
    usage:
      'sevmind browser set credentials --user <user> --pass <pass> [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'user', 'pass', 'worktree']
  },
  {
    path: ['browser', 'set', 'media'],
    retiredPaths: [['set', 'media']],
    summary:
      'Set color scheme and reduced motion preferences (omitted ones reset to no preference)',
    usage:
      'sevmind browser set media [--color-scheme <dark|light>] [--reduced-motion <reduce|no-preference>] [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'color-scheme', 'reduced-motion', 'worktree']
  },
  {
    path: ['browser', 'clipboard', 'read'],
    retiredPaths: [['clipboard', 'read']],
    summary: 'Read clipboard contents',
    usage: 'sevmind browser clipboard read [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'worktree']
  },
  {
    path: ['browser', 'clipboard', 'write'],
    retiredPaths: [['clipboard', 'write']],
    summary: 'Write text to clipboard',
    usage: 'sevmind browser clipboard write --text <text> [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'text', 'worktree']
  },
  {
    path: ['browser', 'dialog', 'accept'],
    retiredPaths: [['dialog', 'accept']],
    summary: 'Accept a browser dialog',
    usage: 'sevmind browser dialog accept [--text <text>] [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'text', 'worktree']
  },
  {
    path: ['browser', 'dialog', 'dismiss'],
    retiredPaths: [['dialog', 'dismiss']],
    summary: 'Dismiss a browser dialog',
    usage: 'sevmind browser dialog dismiss [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'worktree']
  },
  {
    path: ['browser', 'storage', 'local', 'get'],
    retiredPaths: [['storage', 'local', 'get']],
    summary: 'Get a localStorage value by key',
    usage: 'sevmind browser storage local get --key <key> [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'key', 'worktree']
  },
  {
    path: ['browser', 'storage', 'local', 'set'],
    retiredPaths: [['storage', 'local', 'set']],
    summary: 'Set a localStorage value',
    usage:
      'sevmind browser storage local set --key <key> --value <value> [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'key', 'value', 'worktree']
  },
  {
    path: ['browser', 'storage', 'local', 'clear'],
    retiredPaths: [['storage', 'local', 'clear']],
    destructive: true,
    summary: 'Clear all localStorage',
    usage: 'sevmind browser storage local clear [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'worktree']
  },
  {
    path: ['browser', 'storage', 'session', 'get'],
    retiredPaths: [['storage', 'session', 'get']],
    summary: 'Get a sessionStorage value by key',
    usage: 'sevmind browser storage session get --key <key> [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'key', 'worktree']
  },
  {
    path: ['browser', 'storage', 'session', 'set'],
    retiredPaths: [['storage', 'session', 'set']],
    summary: 'Set a sessionStorage value',
    usage:
      'sevmind browser storage session set --key <key> --value <value> [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'key', 'value', 'worktree']
  },
  {
    path: ['browser', 'storage', 'session', 'clear'],
    retiredPaths: [['storage', 'session', 'clear']],
    destructive: true,
    summary: 'Clear all sessionStorage',
    usage: 'sevmind browser storage session clear [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'worktree']
  },
  {
    path: ['browser', 'download'],
    retiredPaths: [['download']],
    summary: 'Download a file by clicking a selector',
    usage:
      'sevmind browser download --selector <ref> --path <path> [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'selector', 'path', 'worktree']
  },
  {
    path: ['browser', 'highlight'],
    retiredPaths: [['highlight']],
    summary: 'Highlight an element by selector',
    usage: 'sevmind browser highlight --selector <ref> [--worktree <selector>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'selector', 'worktree']
  }
])
