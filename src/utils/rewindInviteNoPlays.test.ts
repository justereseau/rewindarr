// Fork
import { Settings } from '@/types/settings'
import { cloneDeep } from 'lodash'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS } from './constants'
import { buildRewindEmail } from './emailContent'
import { getEmailIntl } from './emailIntl'
import { EmailRecipient } from './emailRecipients'
import { getStatsSource } from './statsSource'

vi.mock('./statsSource', () => ({ getStatsSource: vi.fn() }))
vi.mock('./rewindTeaser', () => ({
  getRewindTeaserValues: vi.fn(async () => null),
}))
vi.mock('./emailLinks', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./emailLinks')>()),
  getRewindShareUrl: () => 'https://rewind.example.com/rewind?key=SHARE',
  getUnsubscribeUrl: () => 'https://rewind.example.com/unsubscribe',
}))

const RECIPIENT: EmailRecipient = {
  id: '1',
  name: 'Alice',
  thumb: null,
  customAddress: '',
  foundAddress: 'alice@example.com',
  address: 'alice@example.com',
  isSubscribed: true,
  isInvited: true,
}

let settings: Settings

function playing(isPlaying: boolean) {
  vi.mocked(getStatsSource).mockReturnValue({
    getMediaStats: async () =>
      isPlaying ? { movie: { count: 3, duration: 600 } } : {},
  } as unknown as ReturnType<typeof getStatsSource>)
}

async function build(options?: { inactiveOnly?: boolean }) {
  return buildRewindEmail(
    settings,
    await getEmailIntl('fr'),
    RECIPIENT,
    'https://rewind.example.com',
    [],
    options,
  )
}

beforeEach(() => {
  settings = cloneDeep(DEFAULT_SETTINGS)
})

describe('buildRewindEmail', () => {
  it('sends someone who played nothing the same invite, with their link', async () => {
    playing(false)

    const withoutPlays = await build()

    playing(true)

    const withPlays = await build()

    if (withoutPlays.status !== 'ready' || withPlays.status !== 'ready') {
      throw new Error('not ready')
    }

    expect(withoutPlays.email.subject).toBe(withPlays.email.subject)
    expect(withoutPlays.email.html).toContain('key=SHARE')
  })

  it('leaves out who played when only those who played nothing are asked for', async () => {
    playing(true)

    expect(await build({ inactiveOnly: true })).toEqual({
      status: 'skipped',
      reason: 'hasPlays',
    })
  })

  it('sends who played nothing when only they are asked for', async () => {
    playing(false)

    expect(await build({ inactiveOnly: true })).toMatchObject({
      status: 'ready',
    })
  })
})
