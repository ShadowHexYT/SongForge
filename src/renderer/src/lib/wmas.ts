import { create } from 'zustand'
import type { Song } from '@shared/types'
import { api } from './api'
import { useApp } from './store'

/**
 * What Makes a Song (the song breakdown app). Its options only show when it's installed,
 * checked at startup and whenever SongForge gets focus (so installing or removing it is noticed).
 */
export const useWmas = create<{ installed: boolean }>(() => ({ installed: false }))

const check = () =>
  api.wmas
    .path()
    .then((p) => useWmas.setState({ installed: !!p }))
    .catch(() => {})
check()
window.addEventListener('focus', check)

/** Hand a song to What Makes a Song, which opens it on its Break down page. */
export async function breakDown(song?: Song) {
  const { toast } = useApp.getState()
  try {
    const ok = await api.wmas.open(song?.filePath)
    if (!ok) {
      useWmas.setState({ installed: false })
      toast({ kind: 'error', title: 'What Makes a Song isn’t installed' })
    } else if (song) toast({ kind: 'success', title: `Opening “${song.title}” in What Makes a Song`, body: 'Pick how to split it there and press Break it down.' })
  } catch (e) {
    toast({ kind: 'error', title: 'Couldn’t open What Makes a Song', body: String((e as Error).message ?? e) })
  }
}
