import { existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const cap = (...args) =>
  execFileSync(
    process.execPath,
    ['node_modules/@capacitor/cli/bin/capacitor', ...args],
    { stdio: 'inherit' },
  )
if (!existsSync('android')) cap('add', 'android')
await import('./android-permissions.mjs')
await import('./android-branding.mjs')
cap('sync', 'android')
