import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { windowsFsPath } from '../wsl/filesystem/wsl-unc-drive-fs-path'

export function orcaYamlPath(repoPath: string): string {
  const primary = join(repoPath, 'sevmind.yaml')
  const legacy = join(repoPath, 'orca.yaml')
  try {
    if (!existsSync(primary) && existsSync(legacy)) {
      return windowsFsPath(legacy)
    }
  } catch {}
  return windowsFsPath(primary)
}
