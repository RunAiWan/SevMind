import { existsSync, lstatSync, renameSync, symlinkSync } from 'node:fs'
import { mkdir, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

/** Visible user home directory for CLI/runtime state, hooks, credentials and threads. */
export const SEVMIND_USER_DIR_NAME = '.sevmind'
/** Legacy upstream home directory accepted/migrated on first run. */
export const LEGACY_ORCA_USER_DIR_NAME = '.orca'

let migrationAttempted = false

/** Moves an existing ~/.sevmind into ~/.sevmind and leaves a compatibility symlink behind. */
export function migrateLegacyUserDirectory(): void {
  if (migrationAttempted) {
    return
  }
  migrationAttempted = true
  try {
    const home = homedir()
    const next = join(home, SEVMIND_USER_DIR_NAME)
    const legacy = join(home, LEGACY_ORCA_USER_DIR_NAME)
    if (!existsSync(legacy)) {
      return
    }
    const legacyStat = lstatSync(legacy)
    if (legacyStat.isSymbolicLink()) {
      return
    }
    if (!existsSync(next)) {
      renameSync(legacy, next)
      try {
        symlinkSync(next, legacy, 'dir')
      } catch {}
    }
    // Also migrate the old default workspace root ~/orca -> ~/sevmind.
    const legacyWorkspace = join(home, 'orca')
    const nextWorkspace = join(home, 'sevmind')
    if (existsSync(legacyWorkspace) && !existsSync(nextWorkspace)) {
      const workspaceStat = lstatSync(legacyWorkspace)
      if (workspaceStat.isDirectory() && !workspaceStat.isSymbolicLink()) {
        renameSync(legacyWorkspace, nextWorkspace)
        try {
          symlinkSync(nextWorkspace, legacyWorkspace, 'dir')
        } catch {}
      }
    }
  } catch {
    // Never block startup on migration; existing paths remain readable.
  }
}

export function orcaUserDir(): string {
  migrateLegacyUserDirectory()
  const home = homedir()
  const next = join(home, SEVMIND_USER_DIR_NAME)
  const legacy = join(home, LEGACY_ORCA_USER_DIR_NAME)
  if (!existsSync(next) && existsSync(legacy)) {
    try {
      if (!lstatSync(legacy).isSymbolicLink()) {
        return legacy
      }
    } catch {}
  }
  return next
}

export async function ensureOrcaUserDir(): Promise<void> {
  const dir = orcaUserDir()
  try {
    await stat(dir)
  } catch {
    await mkdir(dir, { recursive: true })
  }
}
