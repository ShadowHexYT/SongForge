import { existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import type { Song, SongMeta } from '@shared/types'
import { guessFromTitle } from '@shared/parseTitle'
import { exportSong } from './audio'
import { searchLyrics } from './lyrics'
import { ensureDir, getSettings, paths } from './store'
import { ffmpegPath, run } from './tools'
import { prepareSource } from './youtube'

type Progress = (stage: string, percent: number, detail?: string) => void

/** Lyrics are only kept when their length matches, so synced lines don't drift. */
async function findLyrics(meta: SongMeta, duration: number): Promise<Partial<Pick<SongMeta, 'lyrics' | 'syncedLyrics'>>> {
  try {
    const hit = (await searchLyrics(meta.title, meta.artist, duration)).find((r) => !r.instrumental && Math.abs(r.duration - duration) <= 6)
    return hit ? { lyrics: hit.plain, syncedLyrics: hit.synced || undefined } : {}
  } catch {
    return {}
  }
}

/** Square cover from the video thumbnail (center crop), like the editor's default. */
async function squareCover(thumb: string | null, id: string, signal: AbortSignal): Promise<string | null> {
  if (!thumb || !existsSync(thumb)) return null
  const out = join(ensureDir(paths.tmp), `quick-${id}.jpg`)
  const r = await run(ffmpegPath(), ['-y', '-v', 'error', '-i', thumb, '-vf', "crop='min(iw,ih)':'min(iw,ih)',scale=800:800", '-frames:v', '1', '-q:v', '3', out], { signal })
  return r.code === 0 && existsSync(out) ? out : null
}

/**
 * Quick download: save the whole video as a tagged MP3 without opening the editor.
 * Title and artist are guessed from the video, lyrics are added when a match of the same length is found.
 */
export async function quickDownload(url: string, onProgress: Progress, signal: AbortSignal): Promise<Song> {
  const source = await prepareSource(url, false, (stage, pct) => onProgress(stage, pct * 0.7), signal)
  onProgress('Naming the song', 72)
  const g = guessFromTitle(source.title, source.channel)
  const meta: SongMeta = {
    title: source.track || g.title || source.title,
    artist: source.artist || g.artist,
    album: source.album || '',
    year: source.uploadDate?.slice(0, 4) ?? '',
    genre: '',
    lyrics: ''
  }
  Object.assign(meta, await findLyrics(meta, source.duration))
  const cover = await squareCover(source.thumbnailPath, source.id, signal)
  const s = getSettings()
  try {
    return await exportSong(
      {
        jobId: '',
        source: { id: source.id, url: source.url, title: source.title, audioPath: source.audioPath },
        meta,
        clip: {
          start: 0,
          end: source.duration,
          fadeIn: 0,
          fadeOut: 0,
          normalize: s.defaultNormalize,
          cleanup: 'none',
          gain: 0,
          pitch: 0,
          speed: 1,
          fx: { bass: 0, mid: 0, treble: 0, reverb: 0, room: 0.5 }
        },
        cover
      },
      (stage, pct) => onProgress(stage, 75 + pct * 0.25),
      signal
    )
  } finally {
    if (cover) rmSync(cover, { force: true })
  }
}
