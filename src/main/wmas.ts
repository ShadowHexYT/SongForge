import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { run } from './tools'

/**
 * What Makes a Song (Hunter's song breakdown app) integration. The option only shows when it's installed.
 * Its installer registers "What Makes a Song" under the per-user Uninstall key; the default
 * install folder is the fallback.
 */
const NAME = 'What Makes a Song'
const EXE = 'what-makes-a-song.exe'

let cached: { exe: string | null; at: number } | null = null

async function fromRegistry(): Promise<string | null> {
  for (const hive of ['HKCU', 'HKLM']) {
    const r = await run('reg', ['query', `${hive}\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${NAME}`, '/v', 'InstallLocation']).catch(() => null)
    const m = r?.code === 0 ? r.stdout.match(/InstallLocation\s+REG_\w+\s+(.+)/) : null
    if (m) {
      const exe = join(m[1].trim().replace(/^"|"$/g, ''), EXE)
      if (existsSync(exe)) return exe
    }
  }
  return null
}

/** Path to What Makes a Song, or null when it isn't installed. Checked at most every 30 s. */
export async function wmasPath(): Promise<string | null> {
  // Testing (test profiles only): use a local build instead of the installed app
  if (process.env.SONGFORGE_PROFILE && process.env.SONGFORGE_WMAS_EXE) return process.env.SONGFORGE_WMAS_EXE
  if (cached && Date.now() - cached.at < 30_000) return cached.exe
  let exe = await fromRegistry()
  if (!exe) {
    const guess = join(process.env.LOCALAPPDATA ?? '', NAME, EXE)
    exe = existsSync(guess) ? guess : null
  }
  cached = { exe, at: Date.now() }
  return exe
}

/** Open What Makes a Song, optionally with a song ready to break down. */
export async function openInWmas(file?: string): Promise<boolean> {
  const exe = await wmasPath()
  if (!exe) return false
  if (file && !existsSync(file)) throw new Error('The MP3 for this song is missing from disk.')
  const args = file ? ['--open', file] : []
  // Testing: extra arguments such as "--at X,Y" to open it on a second screen
  if (process.env.SONGFORGE_PROFILE && process.env.SONGFORGE_WMAS_ARGS) args.push(...process.env.SONGFORGE_WMAS_ARGS.split(' '))
  const child = spawn(exe, args, { detached: true, stdio: 'ignore', windowsHide: false })
  child.on('error', () => {})
  child.unref()
  return true
}
