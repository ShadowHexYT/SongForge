import { closeSync, linkSync, openSync, renameSync, rmSync } from 'node:fs'
import { join, relative } from 'node:path'

/** The staged file lives on the output volume. Only the song being edited may be replaced. */
export function publishMp3(staged: string, dir: string, base: string, previous?: string): string {
  for (let i = 1; ; i++) {
    const dest = join(dir, i === 1 ? `${base}.mp3` : `${base} (${i}).mp3`)
    if (previous && relative(previous, dest) === '') {
      renameSync(staged, dest)
      return dest
    }
    try {
      // Publish a complete file in one exclusive operation. The caller cleans up the staging name.
      linkSync(staged, dest)
      return dest
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code
      if (code === 'EEXIST') continue
      if (!['EPERM', 'ENOTSUP', 'ENOSYS', 'EINVAL', 'EOPNOTSUPP'].includes(code ?? '')) throw error
    }
    // FAT and some network shares lack hard links. Reserve before renaming there.
    try {
      closeSync(openSync(dest, 'wx'))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'EEXIST') continue
      throw error
    }
    try {
      renameSync(staged, dest)
      return dest
    } catch (error) {
      rmSync(dest, { force: true })
      throw error
    }
  }
}
