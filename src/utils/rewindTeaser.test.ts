import { HistoryPlay, MediaStats } from '@/types/statsSource'
import { cloneDeep } from 'lodash'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS } from './constants'
import { getEmailIntl } from './emailIntl'
import {
  getPlaybackHabits,
  getTopMediaItems,
  getUserTotalDuration,
} from './getRewind'
import { getRewindTeaserValues } from './rewindTeaser'
import { getHistoryStatus, getStatsSource } from './statsSource'

vi.mock('next-intl/server', () => ({ getTranslations: vi.fn() }))
vi.mock('./getSettings', () => ({ default: vi.fn() }))
vi.mock('./getRewind', () => ({
  getPlaybackHabits: vi.fn(),
  getTopMediaItems: vi.fn(),
  getUserTotalDuration: vi.fn(),
}))
vi.mock('./statsSource', () => ({
  getHistoryStatus: vi.fn(),
  getStatsSource: vi.fn(),
}))

const HOUR = 60 * 60
const PERIOD = { since: '2026-01-01', until: '2027-01-01', year: 2026 }

// One episode an evening, from January 1st
function episodes(count: number): HistoryPlay[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `e${index}`,
    startedAt: Date.parse(`2026-01-01T20:00:00Z`) + index * 24 * HOUR * 1000,
    mediaType: 'episode',
    durationMs: 50 * 60 * 1000,
    percentComplete: 100,
    title: `Episode ${index + 1}`,
    showTitle: 'Severance',
    artistName: null,
    year: 2022,
    thumb: '',
    ratingKey: null,
    grandparentRatingKey: null,
    mediaId: null,
    showMediaId: null,
    imdbId: null,
    tmdbId: null,
    identityId: 'alice',
    avatar: '',
    seasonNumber: 1,
    episodeNumber: index + 1,
    transcodeDecision: null,
    lengthMs: null,
    userId: '1',
    userName: 'alice',
  }))
}

function stats(showPlays: number): MediaStats {
  return {
    shows: { count: showPlays, duration: showPlays * 50 * 60 },
    movies: { count: 0, duration: 0 },
    audio: { count: 0, duration: null },
  }
}

function setUp(plays: HistoryPlay[]) {
  vi.mocked(getStatsSource).mockReturnValue({
    getHistoryPlays: vi.fn().mockResolvedValue(plays),
  } as never)
  vi.mocked(getHistoryStatus).mockResolvedValue({ isComplete: false } as never)
  vi.mocked(getUserTotalDuration).mockResolvedValue(plays.length * 50 * 60)
  vi.mocked(getTopMediaItems).mockResolvedValue({
    shows: plays.length
      ? [{ title: 'Severance', total_duration: plays.length * 50 * 60 }]
      : [],
    movies: [],
    audio: [],
  } as never)
  vi.mocked(getPlaybackHabits).mockResolvedValue({
    peakHour: 20,
    peakDayIndex: 4,
    totalPlays: plays.length,
    hourly: Array.from({ length: 24 }, (_, hour) =>
      hour === 20 ? plays.length : 0,
    ),
    daily: [0, 0, 0, 0, plays.length, 0, 0],
  })
}

describe('getRewindTeaserValues', () => {
  const settings = cloneDeep(DEFAULT_SETTINGS)

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('gives the watch time, the top show and the personality', async () => {
    setUp(episodes(40))

    const intl = await getEmailIntl('en-US')
    const values = await getRewindTeaserValues(
      settings,
      intl,
      '1',
      [],
      PERIOD,
      stats(40),
    )

    expect(values?.watchTime).toBe('1 day 9 hrs')
    expect(values?.topShow).toBe('Severance')
    expect(values?.personality).toBeTruthy()
    expect(values?.personality).not.toContain('Rewind.Personality')
  })

  it('leaves out what there is too little of', async () => {
    setUp(episodes(2))

    const intl = await getEmailIntl('en-US')
    const values = await getRewindTeaserValues(
      settings,
      intl,
      '1',
      [],
      PERIOD,
      stats(2),
    )

    expect(values?.watchTime).toBeTruthy()
    expect(values?.personality).toBeUndefined()
  })

  it("is null when the stats can't be read", async () => {
    setUp(episodes(40))
    vi.mocked(getTopMediaItems).mockRejectedValue(new Error('down'))
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const intl = await getEmailIntl('en-US')

    expect(
      await getRewindTeaserValues(settings, intl, '1', [], PERIOD, stats(40)),
    ).toBeNull()
  })
})
