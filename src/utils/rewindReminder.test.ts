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

const APP_URL = 'https://rewind.example.com'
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
    APP_URL,
    [],
    options,
  )
}

beforeEach(() => {
  settings = cloneDeep(DEFAULT_SETTINGS)
  settings.general.serverName = 'Chez Lucas'
  settings.email.seerrPublicUrl = 'https://seerr.example.com'
  settings.connection.seerrUrl = 'http://seerr.local'
  settings.connection.seerrApiKey = 'key'
})

describe('buildRewindEmail for someone who played nothing', () => {
  beforeEach(() => playing(false))

  it('reminds them of their access, and leads to the app', async () => {
    const result = await build()

    expect(result).toMatchObject({
      status: 'ready',
      email: {
        to: 'alice@example.com',
        subject: 'Alice, vous avez toujours accès à Chez Lucas',
      },
    })

    if (result.status !== 'ready') {
      throw new Error('not ready')
    }

    expect(result.email.html).toContain(APP_URL)
    expect(result.email.html).toContain('Seerr (anciennement Ombi)')
    expect(result.email.headers?.['List-Unsubscribe']).toContain('unsubscribe')
  })

  it('is the one sent when only they are asked for', async () => {
    expect(await build({ inactiveOnly: true })).toMatchObject({
      status: 'ready',
    })
  })
})

describe('buildRewindEmail for someone who played', () => {
  beforeEach(() => playing(true))

  it('sends their Rewind invite', async () => {
    const result = await build()

    expect(result).toMatchObject({
      status: 'ready',
      email: { subject: expect.not.stringContaining('toujours accès') },
    })
  })

  it('leaves them out when only those who played nothing are asked for', async () => {
    expect(await build({ inactiveOnly: true })).toEqual({
      status: 'skipped',
      reason: 'hasPlays',
    })
  })
})
