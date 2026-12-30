const { chmodSync, existsSync, readdirSync, readFileSync, writeFileSync } = require('node:fs')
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
  ...existingResource(
    'src/shared/text/emojibase-en-shortcodes.json',
    'node_modules/emojibase-data/en/shortcodes/emojibase.json'
  )
]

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
    '!{.oxlintrc.json,.oxfmtrc.json,components.json,orca.yaml,pnpm-workspace.yaml}',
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
    'out/main/plugins/artifacts/plugin-artifact-validation.js',
    'out/main/plugins/artifacts/plugin-content-hash.js',
    'out/main/plugins/artifacts/plugin-host-call-validation.js',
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
      ...createPackagedRuntimeNodeModuleResources('darwin'),
      ...existingResource('resources/darwin/bin/orca', 'bin/orca'),
      ...existingResource('node_modules/@agent-browser/cli-darwin-arm64/bin/agent-browser', 'agent-browser-darwin-arm64'),
      ...existingResource('node_modules/@agent-browser/cli-darwin-x64/bin/agent-browser', 'agent-browser-darwin-x64')
    ],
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
      ...(existsSync(join(projectDir, 'node_modules/@vscode/windows-process-tree/package.json'))
        ? createPackagedRuntimeNodeModuleResources('win32')
        : []),
      ...existingResource('resources/win32/bin/orca.cmd', 'bin/orca.cmd'),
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
