const {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync
} = require('node:fs')
const { execFileSync } = require('node:child_process')
const { join, resolve } = require('node:path')
const {
  createPackagedRuntimeNodeModuleResources,
  normalizeElectronArchitecture,
  prunePackagedRuntimeNodeModules,
  prunePackagedUnusedSharedFiles
} = require('./packaged-runtime-node-modules.cjs')
const {
  bundledRipgrepExtraResources,
  finalizePackagedRipgrep
} = require('./bundled-ripgrep-resources.cjs')
const {
  MACOS_FOLDER_USAGE_DESCRIPTIONS
} = require('./scripts/desktop-distribution/macos/macos-folder-usage-descriptions.cjs')
const {
  ensureBundledProviderExec,
  finalizePackagedProviderExec
} = require('./provider-exec-resources.cjs')

const projectDir = resolve(__dirname, '..')
const hasAppleSigning = Boolean(process.env.CSC_LINK && process.env.CSC_KEY_PASSWORD)
const hasAppleNotarize = Boolean(
  hasAppleSigning &&
    process.env.APPLE_ID &&
    process.env.APPLE_APP_SPECIFIC_PASSWORD &&
    process.env.APPLE_TEAM_ID
)

const existingResource = (from, to, filter) =>
  existsSync(join(projectDir, from))
    ? [{ from, to, ...(filter ? { filter } : {}) }]
    : []

const commonExtraResources = [
  ...bundledRipgrepExtraResources,
  ...existingResource('resources/plugins/launch', 'plugins/launch'),
  ...existingResource('resources/plugins', 'plugins', ['declarative/*.d.ts', 'types/*.d.ts']),
  ...existingResource('resources/native-chat-visuals', 'native-chat-visuals'),
  ...existingResource('resources/skills', 'skills'),
  ...existingResource('node_modules/agent-browser/skills/agent-browser', 'skills/agent-browser'),
  ...existingResource('node_modules/agent-browser/skill-data', 'skill-data'),
  ...existingResource('out/relay/wsl', 'relay/wsl'),
  ...existingResource('out/orcad-template', 'orcad-template'),
  ...existingResource(
    'src/shared/text/emojibase-en-shortcodes.json',
    'node_modules/emojibase-data/en/shortcodes/emojibase.json'
  )
]

function createPlatformRustHelperResources(platform) {
  const exe = platform === 'win32' ? '.exe' : ''
  return [
    {
      from: `native/orca-sidecar/.build/${platform}-\${arch}`,
      to: 'bin',
      filter: [`orca-sidecar${exe}`]
    },
    {
      from: `native/orca-terminal-host/.build/${platform}-\${arch}`,
      to: 'bin',
      filter: [`orca-terminal-host${exe}`]
    }
  ]
}

function createMacHelperExtraFiles() {
  const helpers = [
    ['native/notification-status-macos/.build/release/orca-notification-status', 'MacOS/orca-notification-status'],
    ['native/keyboard-layout-macos/.build/release/orca-keyboard-layout', 'MacOS/orca-keyboard-layout'],
    ['native/process-footprint-macos/.build/release/orca-process-footprint', 'MacOS/orca-process-footprint'],
    ['native/socket-owner-macos/.build/release/orca-socket-owner', 'MacOS/orca-socket-owner'],
    ['native/provider-exec/.build/darwin-${arch}/orca-provider-exec', 'MacOS/orca-provider-exec'],
    ['native/process-query-macos/.build/darwin-${arch}/orca-process-query', 'MacOS/orca-process-query']
  ]
  return helpers.map(([from, to]) => ({ from, to }))
}

async function buildSevMindPackagingHelpers(context) {
  const platform = context.electronPlatformName
  const arch = normalizeElectronArchitecture(context.arch)
  if (platform !== 'win32') {
    ensureBundledProviderExec(platform, context.arch)
  }
  const tasks = [
    import('./scripts/native-build/build-journal-file-lock.mjs').then(({ buildJournalFileLock }) => {
      const lockName = platform === 'win32' ? 'journal-file-lock.exe' : 'journal-file-lock'
      buildJournalFileLock(
        join(projectDir, 'native/journal-file-lock/.build', arch, lockName),
        arch,
        { glibcFloor: platform === 'linux' ? 'desktop' : false }
      )
    }),
    ...(platform === 'darwin'
      ? [
          import('./scripts/native-build/macos/build-process-query-macos.mjs').then(
            ({ buildProcessQueryMacos }) => buildProcessQueryMacos({ target: `darwin-${arch}` })
          )
        ]
      : []),
    ...(platform !== 'win32'
      ? [
          import('./scripts/native-build/build-worktree-cow-clone.mjs').then(
            ({ buildWorktreeCowClone }) => {
              buildWorktreeCowClone(
                join(projectDir, 'native/worktree-cow-clone/.build', arch, 'orca-worktree-cow-clone'),
                arch,
                { glibcFloor: platform === 'linux' ? 'desktop' : false }
              )
            }
          )
        ]
      : [])
  ]
  await Promise.all(tasks)

  // Rust helpers need a cargo toolchain. CI runners provide it; local macOS builds may
  // reuse prebuilt binaries already staged under native/*/.build instead of failing.
  const rustTasks = [
    import('./scripts/native-build/build-orca-sidecar.mjs').then(({ buildOrcaSidecar }) => {
      const sidecarName = platform === 'win32' ? 'orca-sidecar.exe' : 'orca-sidecar'
      buildOrcaSidecar(
        join(projectDir, 'native/orca-sidecar/.build', `${platform}-${arch}`, sidecarName),
        arch,
        { platform, optional: true }
      )
    }),
    import('./scripts/native-build/build-orca-terminal-host.mjs').then(
      ({ buildOrcaTerminalHost }) => {
        const binName = platform === 'win32' ? 'orca-terminal-host.exe' : 'orca-terminal-host'
        buildOrcaTerminalHost(
          join(projectDir, 'native/orca-terminal-host/.build', `${platform}-${arch}`, binName),
          arch,
          { platform, optional: process.env.CI !== 'true' }
        )
      }
    )
  ]
  try {
    await Promise.all(rustTasks)
  } catch (error) {
    if (process.env.CI === 'true') {
      throw error
    }
    console.warn('[sevmind] Rust helper build skipped locally:', error?.message ?? error)
  }
  // Local macOS machines without cargo can reuse the helper binaries shipped by an
  // installed Orca.app so an unpacked SevMind build still launches providers/terminals.
  if (platform === 'darwin' && process.platform === 'darwin') {
    for (const name of ['orca-sidecar', 'orca-terminal-host']) {
      const output = join(projectDir, 'native', name, '.build', `darwin-${arch}`, name)
      const fallback = join('/Applications/Orca.app/Contents/Resources/bin', name)
      if (!existsSync(output) && existsSync(fallback)) {
        mkdirSync(join(output, '..'), { recursive: true })
        copyFileSync(fallback, output)
        chmodSync(output, 0o755)
        console.log(`[sevmind] staged local ${name} helper from Orca.app`)
      }
    }
  }
}

function finalizeSevMindNativeHelpers(resourcesDir, platform) {
  const helperNames =
    platform === 'win32'
      ? ['journal-file-lock.exe', 'orca-worktree-cow-clone.exe', 'orca-sidecar.exe', 'orca-terminal-host.exe']
      : ['journal-file-lock', 'orca-worktree-cow-clone', 'orca-sidecar', 'orca-terminal-host']
  for (const filename of helperNames) {
    const helperPath = join(resourcesDir, 'bin', filename)
    if (existsSync(helperPath)) {
      try {
        chmodSync(helperPath, 0o755)
      } catch {}
    }
  }
  if (platform === 'darwin') {
    finalizePackagedProviderExec(resourcesDir, 'darwin')
    const processQuery = join(resourcesDir, '..', 'MacOS', 'orca-process-query')
    if (existsSync(processQuery)) {
      try {
        chmodSync(processQuery, 0o755)
      } catch {}
    }
    for (const filename of [
      'orca-keyboard-layout',
      'orca-notification-status',
      'orca-process-footprint',
      'orca-socket-owner'
    ]) {
      const helperPath = join(resourcesDir, '..', 'MacOS', filename)
      if (existsSync(helperPath)) {
        try {
          chmodSync(helperPath, 0o755)
        } catch {}
      }
    }
  }
}

const macUsageDescriptions = {
  NSAppleEventsUsageDescription:
    'SevMind allows terminal-launched developer tools to automate local apps when you request it.',
  NSCameraUsageDescription: "SevMind requests camera access when a workspace tool uses it.",
  NSMicrophoneUsageDescription:
    'SevMind allows developer tools to access the microphone when you request it.',
  NSLocalNetworkUsageDescription:
    'SevMind discovers and connects to local development servers when you request it.',
  ...MACOS_FOLDER_USAGE_DESCRIPTIONS
}

function readPlatformName(platform) {
  const name = typeof platform === 'string' ? platform : platform?.nodeName
  if (!name) {
    throw new Error('electron-builder native rebuild context is missing platform.nodeName')
  }
  return name
}

function readArchName(arch) {
  if (!arch || typeof arch !== 'string') {
    throw new Error('electron-builder native rebuild context is missing arch')
  }
  return arch
}

function rebuildSevMindNativeDeps(context) {
  const platform = readPlatformName(context?.platform)
  const arch = readArchName(context?.arch)
  const canReuse =
    process.env.ORCA_REUSE_PREPARED_NATIVE_RUNTIME === '1' &&
    platform === process.platform &&
    arch === process.arch
  execFileSync(
    process.execPath,
    [
      'config/scripts/native-build/node-addons/rebuild-native-deps.mjs',
      `--platform=${platform}`,
      `--arch=${arch}`,
      ...(canReuse ? [] : ['--force'])
    ],
    { cwd: projectDir, stdio: 'inherit' }
  )
  // Return false to skip electron-builder's full rebuild of optional modules.
  return false
}

function stampPackagedCliVersion(resourcesDir, version) {
  const packageJsonPath = join(resourcesDir, 'app.asar.unpacked', 'out', 'package.json')
  if (!existsSync(packageJsonPath)) {
    return
  }
  const pkg = JSON.parse(readFileSync(packageJsonPath, 'utf8'))
  pkg.version = version
  writeFileSync(packageJsonPath, `${JSON.stringify(pkg, null, 2)}\n`)
}

/** @type {import('electron-builder').Configuration} */
module.exports = {
  appId: 'com.runaiwan.sevmind',
  productName: 'SevMind',
  protocols: [{ name: 'SevMind', schemes: ['sevmind', 'orca'] }],
  directories: {
    buildResources: 'resources/build',
    output: 'dist'
  },
  files: [
    '!**/.vscode/*',
    '!src{,/**/*}',
    '!out/desktop-bun-aot{,/**/*}',
    '!out/desktop-bun-aot-core{,/**/*}',
    '!out/desktop-daemon-jit{,/**/*}',
    '!out/orcad{,/**/*}',
    '!out/orcad-*{,/**/*}',
    '!out/.orcad-*{,/**/*}',
    '!out/runtimes{,/**/*}',
    '!out/node-runtime-cache{,/**/*}',
    '!config{,/**/*}',
    '!cloud{,/**/*}',
    '!.build{,/**/*}',
    '!.cache{,/**/*}',
    '!.tmp{,/**/*}',
    '!.mcp.json',
    '!docs{,/**/*}',
    '!mobile{,/**/*}',
    '!native{,/**/*}',
    '!skills{,/**/*}',
    '!tests{,/**/*}',
    '!pr-evidence{,/**/*}',
    '!notes{,/**/*}',
    '!{.claude,.grok,.agents,.codex}{,/**/*}',
    '!Casks{,/**/*}',
    '!{AGENTS.md,CLAUDE.md,DEVELOPING.md,bundle-size-progress.md,ORCHESTRATION_IMPLEMENTATION_CHECKLIST.md,ORCHESTRATION_STRUCTURED_OUTPUT_DESIGN.md}',
    '!out/**/*.test.js',
    '!out/**/*.map',
    '!out/mobile-web-sourcemaps/**',
    '!out/renderer/.vite{,/**/*}',
    '!out/web{,/**/*}',
    '!out/electron-dev{,/**/*}',
    '!out/native{,/**/*}',
    '!out/packages{,/**/*}',
    '!out/e2e-native{,/**/*}',
    '!out/relay{,/**/*}',
    '!electron.vite.config.{js,ts,mjs,cjs}',
    '!{.oxlintrc.json,.oxfmtrc.json,components.json,sevmind.yaml,pnpm-workspace.yaml}',
    '!{.eslintcache,eslint.config.mjs,.prettierignore,.prettierrc.yaml,CHANGELOG.md,README.md}',
    '!{.env,.env.*,.npmrc,pnpm-lock.yaml}',
    '!tsconfig.json',
    '!resources/onboarding/feature-wall/**',
    '!resources/skills/**',
    '!resources/native-chat-visuals/**',
    '!resources/plugins/launch/**',
    '!resources/plugins/types/**',
    '!node_modules{,/**/*}',
    '!resources/win32{,/**/*}',
    '!resources/darwin{,/**/*}',
    '!resources/linux{,/**/*}',
    '!resources/licenses/ripgrep{,/**/*}',
    '!resources/{gremlin,opencode,claude}.webp',
    '!resources/ghostty.svg',
    '!resources/openclaude-logo.png',
    '!resources/icon-source{,/**/*}',
    '!resources/build/Assets.car'
  ],
  asarUnpack: [
    'out/package.json',
    'out/cli/**',
    'out/shared/**',
    'out/main/worker-threads/{worker-thread-entry-path,worker-thread-spawn,worker-send-ledger}.js',
    'out/main/agent-hooks/**',
    'out/main/antigravity/**',
    'out/main/claude/**',
    'out/main/codex/**',
    'out/main/daemon/endpoint/publication/daemon-{socket-endpoint-path,private-file-modes}.js',
    'out/main/daemon/executable-host/linux/orcad-node-partner-daemon.js',
    'out/main/copilot/**',
    'out/main/cursor/**',
    'out/main/droid/**',
    'out/main/gemini/**',
    'out/main/gitlab/projects/project-ref-parser.js',
    'out/main/grok/**',
    'out/main/hermes/**',
    'out/main/filesystem/asar-transparent-fs.js',
    'out/main/filesystem/home-path-expansion.js',
    'out/main/filesystem/macos-tree-clone.js',
    'out/main/orca-profiles/profile-index-store.js',
    'out/main/persistence/profile-state/**',
    'out/main/plugins/artifacts/*.js',
    'out/main/plugins/media/*.js',
    'out/main/plugins/installation/*.js',
    'out/main/plugins/catalog/plugin-catalog-release-entry.js',
    'out/main/environment-doctor/environment-doctor.js',
    'out/main/environment-doctor/environment-doctor-host.js',
    'resources/plugins/declarative/*.mjs',
    'out/main/skills/bundled-skill-install/bundled-skill-local-host.js',
    'out/main/skills/bundled-skill-install/bundled-skill-installation.js',
    'out/main/startup/network-compatibility/http1-compatibility-marker.js',
    'out/main/backend/node-service-environment.js',
    'out/main/mcp-servers/agent-files/mcp-connect-bridge.js',
    'out/main/daemon-entry.js',
    'out/main/daemon-relay-entry.js',
    'out/main/session-scanner-service-entry.js',
    'out/main/wsl-transcript-fs-process-entry.js',
    'out/main/foreign-sqlite-reader-entry.js',
    'out/main/agent-identity-worker-entry.js',
    'out/main/imessage-worker-entry.js',
    'out/main/bots-db-worker-entry.js',
    'out/main/orchestration-reader-entry.js',
    'out/main/session-search-worker-entry.js',
    'out/main/journal-sql-worker-entry.js',
    'out/main/journal-sql-reader-entry.js',
    'out/main/plugin-host-entry.js',
    'out/main/browser-extension-native-host-supervisor-entry.js',
    'out/main/computer-sidecar.js',
    'out/main/parcel-watcher-process-entry.js',
    'out/main/orcad/orcad-local-serve-selection-entry.js',
    'out/main/orcad/instance-lock/orcad-instance-lock.js',
    'out/main/orcad/instance-lock/orcad-instance-lock-record.js',
    'out/main/orcad/instance-lock/orcad-process-start-time.js',
    'out/main/orcad/instance-lock/orcad-stale-lock-reclaim.js',
    'out/main/orcad/profile-state/orcad-host-identity-reset.js',
    'out/main/managed-server/orcad-serve-update-runtime.js',
    'out/main/chunks/node-*.js',
    'out/main/chunks/!(*.js)',
    'out/renderer/**',
    'out/mobile-web/**',
    'resources/**'
  ],
  beforePack: buildSevMindPackagingHelpers,
  beforeBuild: rebuildSevMindNativeDeps,
  npmRebuild: true,
  afterPack: async (context) => {
    const resourcesDir =
      context.electronPlatformName === 'darwin'
        ? join(
            context.appOutDir,
            `${context.packager.appInfo.productFilename}.app`,
            'Contents',
            'Resources'
          )
        : join(context.appOutDir, 'resources')
    const arch = normalizeElectronArchitecture(context.arch)
    prunePackagedRuntimeNodeModules(resourcesDir, context.electronPlatformName, arch)
    prunePackagedUnusedSharedFiles(resourcesDir)
    finalizePackagedRipgrep(resourcesDir)
    finalizeSevMindNativeHelpers(resourcesDir, context.electronPlatformName)
    stampPackagedCliVersion(resourcesDir, context.packager.appInfo.version)

    for (const filename of readdirSync(resourcesDir)) {
      if (filename.startsWith('agent-browser-')) {
        try {
          chmodSync(join(resourcesDir, filename), 0o755)
        } catch {}
      }
    }
    const cliLauncher = join(resourcesDir, 'bin', 'orca')
    if (existsSync(cliLauncher) && context.electronPlatformName !== 'win32') {
      try {
        chmodSync(cliLauncher, 0o755)
      } catch {}
    }
  },
  mac: {
    category: 'public.app-category.developer-tools',
    minimumSystemVersion: '13.4',
    icon: 'resources/build/icon.icns',
    entitlements: 'resources/build/entitlements.mac.plist',
    entitlementsInherit: 'resources/build/entitlements.mac.plist',
    extendInfo: macUsageDescriptions,
    hardenedRuntime: hasAppleSigning,
    gatekeeperAssess: false,
    notarize: hasAppleNotarize,
    identity: hasAppleSigning ? undefined : null,
    extraResources: [
      ...commonExtraResources,
      {
        from: 'native/journal-file-lock/.build/${arch}',
        to: 'bin',
        filter: ['journal-file-lock']
      },
      {
        from: 'native/worktree-cow-clone/.build/${arch}',
        to: 'bin',
        filter: ['orca-worktree-cow-clone']
      },
      ...createPlatformRustHelperResources('darwin'),
      ...existingResource('native/computer-use-macos/.build/release/SevMind Computer Use.app', 'SevMind Computer Use.app'),
      ...existingResource('native/menu-bar-macos/.build/release/SevMind Menu Bar.app', 'SevMind Menu Bar.app'),
      ...existingResource('resources/build/Assets.car', 'Assets.car'),
      ...createPackagedRuntimeNodeModuleResources('darwin'),
      ...existingResource('resources/darwin/bin/orca', 'bin/orca'),
      ...existingResource('resources/darwin/bin/sevmind', 'bin/sevmind'),
      ...existingResource('node_modules/@agent-browser/cli-darwin-arm64/bin/agent-browser', 'agent-browser-darwin-arm64'),
      ...existingResource('node_modules/@agent-browser/cli-darwin-x64/bin/agent-browser', 'agent-browser-darwin-x64')
    ],
    extraFiles: createMacHelperExtraFiles(),
    target: [
      { target: 'dmg', arch: ['arm64'] },
      { target: 'zip', arch: ['arm64'] }
    ]
  },
  dmg: {
    artifactName: 'SevMind-${version}-mac-${arch}.${ext}',
    format: 'ULFO',
    iconSize: 96,
    contents: [
      { x: 144, y: 149 },
      { x: 456, y: 149, type: 'link', path: '/Applications' }
    ]
  },
  win: {
    executableName: 'SevMind',
    icon: 'resources/build/icon.ico',
    verifyUpdateCodeSignature: false,
    extraResources: [
      ...commonExtraResources,
      {
        from: 'native/journal-file-lock/.build/${arch}',
        to: 'bin',
        filter: ['journal-file-lock.exe']
      },
      {
        from: 'native/worktree-cow-clone/.build/${arch}',
        to: 'bin',
        filter: ['orca-worktree-cow-clone.exe']
      },
      ...createPlatformRustHelperResources('win32'),
      ...(existsSync(join(projectDir, 'node_modules/@vscode/windows-process-tree/package.json'))
        ? createPackagedRuntimeNodeModuleResources('win32')
        : []),
      ...existingResource('resources/win32/bin/orca.cmd', 'bin/orca.cmd'),
      ...existingResource('resources/win32/bin/sevmind.cmd', 'bin/sevmind.cmd'),
      ...existingResource('native/windows-cli-launcher/.build/orca.exe', 'bin/orca.exe'),
      ...existingResource('native/windows-cli-launcher/.build/orca.exe', 'bin/sevmind.exe'),
      ...existingResource(
        'native/windows-cli-launcher/.build/orca-administrator-restart.exe',
        'bin/orca-administrator-restart.exe'
      ),
      ...existingResource('native/windows-agent-hook/.build/orca-agent-hook.exe', 'bin/orca-agent-hook.exe'),
      ...existingResource('native/computer-use-windows/runtime.ps1', 'computer-use-windows/runtime.ps1'),
      ...existingResource(
        'node_modules/@agent-browser/cli-win32-x64-msvc/bin/agent-browser.exe',
        'agent-browser-win32-x64.exe'
      )
    ],
    target: [{ target: 'nsis', arch: ['x64'] }]
  },
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
    shortcutName: '${productName}',
    uninstallDisplayName: '${productName}',
    createDesktopShortcut: 'always',
    createStartMenuShortcut: true,
    artifactName: 'SevMind-${version}-win-${arch}-setup.${ext}'
  },
  publish: {
    provider: 'github',
    owner: 'RunAiWan',
    repo: 'SevMind',
    releaseType: 'release'
  }
}
