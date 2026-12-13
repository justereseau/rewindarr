// Fork
import { cloneDeep } from 'lodash'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS } from './constants'
import { replaceFile } from './files'
import getSettings from './getSettings'
import { forgetRewindEmailsHandled } from './rewindRelease'

const SAVED = {
  handledYear: 2026,
  lastRun: {
    at: '2026-12-13T19:00:00.000Z',
    year: 2026,
    sent: 3,
    failed: 0,
    skipped: 1,
  },
}

vi.mock('./getSettings', () => ({ default: vi.fn() }))
vi.mock('./files', () => ({
  getErrorCode: () => 'ENOENT',
  replaceFile: vi.fn(),
}))
vi.mock('fs/promises', () => ({
  default: { readFile: vi.fn(async () => JSON.stringify(SAVED)) },
}))

beforeEach(() => {
  vi.mocked(getSettings).mockReturnValue(cloneDeep(DEFAULT_SETTINGS))
  vi.mocked(replaceFile).mockReset()
})

describe('forgetRewindEmailsHandled', () => {
  it('leaves no edition handled, and keeps the last run', async () => {
    await forgetRewindEmailsHandled()

    const [path, content] = vi.mocked(replaceFile).mock.calls[0]

    expect(String(path)).toMatch(/config\/rewind-emails\.json$/)
    expect(JSON.parse(String(content))).toEqual({
      handledYear: null,
      lastRun: SAVED.lastRun,
    })
  })

  it('does it in the test server file while that one is on', async () => {
    const settings = cloneDeep(DEFAULT_SETTINGS)

    settings.email.isTestServerActive = true
    settings.email.testServerHost = 'mailcatcher.local'
    vi.mocked(getSettings).mockReturnValue(settings)

    await forgetRewindEmailsHandled()

    expect(String(vi.mocked(replaceFile).mock.calls[0][0])).toMatch(
      /config\/rewind-emails\.test\.json$/,
    )
  })
})
