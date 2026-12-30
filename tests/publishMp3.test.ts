import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { publishMp3 } from '../src/main/publishMp3'

it('preserves an original on failure and publishes competing outputs separately', () => {
  const dir = mkdtempSync(join(process.cwd(), '.songforge-test-'))
  try {
    const original = join(dir, 'Song.mp3')
    const staged = join(dir, 'replacement.tmp')
    writeFileSync(original, 'original')
    expect(() => publishMp3(staged, dir, 'Song', original)).toThrow()
    expect(readFileSync(original, 'utf8')).toBe('original')

    writeFileSync(staged, 'replacement')
    expect(publishMp3(staged, dir, 'Song', original)).toBe(original)
    const outputs = ['editor', 'quick'].map((content) => {
      const file = join(dir, content + '.tmp')
      writeFileSync(file, content)
      return file
    })
    const saved = outputs.map((file) => publishMp3(file, dir, 'Song'))
    for (const file of outputs) rmSync(file, { force: true })
    expect([original, ...saved].map((file) => readFileSync(file, 'utf8'))).toEqual(['replacement', 'editor', 'quick'])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
