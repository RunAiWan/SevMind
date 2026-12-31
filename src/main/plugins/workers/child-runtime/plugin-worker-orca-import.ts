// No `node:module` import here: `orca plugin test` loads this on Node 20.6, which has no registerHooks.

export const isOrcaSpecifier = (specifier: string): boolean =>
  specifier === 'sevmind' ||
  specifier.startsWith('sevmind/') ||
  specifier === 'orca' ||
  specifier.startsWith('orca/')

/** Why a worker cannot import `orca` at run time; `orca plugin test` says the same. */
export function pluginWorkerOrcaImportMessage(specifier: string): string {
  return `cannot import "${specifier}" at run time: it only provides types. Write \`import type { OrcaWorkerApi } from 'sevmind/worker'\` and use the \`sevmind\` object passed to activate(sevmind).`
}
