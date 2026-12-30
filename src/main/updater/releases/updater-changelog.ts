import type { ChangelogData } from '#shared/updater/update-status-types'

export async function fetchChangelog(
  _incomingVersion: string,
  _localVersion: string
): Promise<ChangelogData | null> {
  // SevMind uses GitHub Releases notes directly instead of orca.dev marketing changelog.
  return null
}
