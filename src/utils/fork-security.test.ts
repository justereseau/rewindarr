// Fork: the fixes for the code scanning alerts (see each helper)
import { describe, expect, it } from 'vitest'
import { toLogValue } from './logValue'
import { getSongName, isByComposer } from './musicPreviewMatch'
import { isTmdbImageUrl } from './tmdbImage'

describe('isTmdbImageUrl', () => {
  it("takes TMDB's own images", () => {
    expect(isTmdbImageUrl('https://image.tmdb.org/t/p/w500/abc.jpg')).toBe(true)
  })

  it('leaves out other hosts that start the same way', () => {
    expect(isTmdbImageUrl('https://image.tmdb.org.example.com/a.jpg')).toBe(
      false,
    )
    expect(isTmdbImageUrl('https://image.tmdb.org@example.com/a.jpg')).toBe(
      false,
    )
    expect(isTmdbImageUrl('http://image.tmdb.org/t/p/w500/abc.jpg')).toBe(false)
  })

  it('leaves out what is not a URL', () => {
    expect(isTmdbImageUrl('/library/metadata/1/thumb/2')).toBe(false)
    expect(isTmdbImageUrl('')).toBe(false)
  })
})

describe('toLogValue', () => {
  it("can't start log lines of its own", () => {
    expect(toLogValue('movie/1\n[AUTH] - User 1 logged in.')).toBe(
      'movie/1[AUTH] - User 1 logged in.',
    )
    expect(toLogValue('tv/2\r\nx')).toBe('tv/2x')
  })

  it('leaves other values as they are', () => {
    expect(toLogValue('search/movie%s')).toBe('search/movie%s')
    expect(toLogValue(42)).toBe('42')
  })
})

describe('getSongName', () => {
  it('drops a version whatever the spaces around it', () => {
    expect(getSongName('Creep  -  Acoustic')).toBe('Creep')
    expect(getSongName('Creep (Live)  [2011 Remaster]')).toBe('Creep')
    expect(getSongName('A (x) B')).toBe('A B')
  })

  it('stays fast on a title full of spaces', () => {
    const title = `a${' '.repeat(100_000)}b`
    const start = performance.now()

    expect(getSongName(title)).toBe('a b')
    expect(performance.now() - start).toBeLessThan(500)
  })

  it('stays fast on a title full of unclosed brackets', () => {
    for (const bracket of ['(', '[']) {
      const title = `a${bracket.repeat(100_000)}`
      const start = performance.now()

      expect(getSongName(title)).toBe(title)
      expect(performance.now() - start).toBeLessThan(500)
    }
  })
})

describe('isByComposer', () => {
  const title = {
    kind: 'movie' as const,
    titles: ['Dune'],
    year: 2021,
    composers: ['Hans Zimmer'],
  }

  it('finds the composer among the credited artists', () => {
    for (const artist of [
      'Hans Zimmer & Lisa Gerrard',
      'Lisa Gerrard feat. Hans Zimmer',
      'Lisa Gerrard ,  Hans Zimmer',
      'Hans Zimmer',
    ]) {
      expect(isByComposer(title, { title: 'Dune', artist })).toBe(true)
    }
  })

  it('stays fast on a credit full of spaces', () => {
    const artist = `Hans${' '.repeat(100_000)}Zimmer`
    const start = performance.now()

    isByComposer(title, { title: 'Dune', artist })
    expect(performance.now() - start).toBeLessThan(500)
  })
})
