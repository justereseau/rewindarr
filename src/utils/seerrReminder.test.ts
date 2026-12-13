// Fork
import { Settings } from '@/types/settings'
import { DEFAULT_SETTINGS } from '@/utils/constants'
import { describe, expect, it } from 'vitest'
import { getEmailIntl } from './emailIntl'
import { getSeerrReminder } from './seerrReminder'

const PUBLIC_URL = 'https://seerr.example.com'

function settingsWith({
  seerrPublicUrl = PUBLIC_URL,
  seerrUrl = 'http://seerr.local:5055',
  seerrApiKey = 'key',
} = {}): Settings {
  return {
    ...DEFAULT_SETTINGS,
    connection: { ...DEFAULT_SETTINGS.connection, seerrUrl, seerrApiKey },
    email: { ...DEFAULT_SETTINGS.email, seerrPublicUrl },
  }
}

describe('getSeerrReminder', async () => {
  const { t } = await getEmailIntl('fr')

  it('links to the public address, in the emails language', () => {
    const [panel] = getSeerrReminder(settingsWith(), t)

    expect(panel).toContainEqual({
      type: 'button',
      href: PUBLIC_URL,
      label: 'Ouvrir Seerr',
    })
  })

  it('says that Seerr was Ombi', () => {
    const [panel] = getSeerrReminder(settingsWith(), t)

    expect(panel).toContainEqual(
      expect.objectContaining({
        type: 'paragraph',
        text: expect.stringContaining('Seerr (anciennement Ombi)'),
      }),
    )
  })

  it('is left out without a public address', () => {
    expect(getSeerrReminder(settingsWith({ seerrPublicUrl: '' }), t)).toEqual(
      [],
    )
  })

  it('is left out while Seerr is not set up', () => {
    expect(getSeerrReminder(settingsWith({ seerrApiKey: '' }), t)).toEqual([])
  })
})
