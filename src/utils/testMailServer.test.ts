// Fork
import { EmailSettings } from '@/types/settings'
import { DEFAULT_SETTINGS } from '@/utils/constants'
import { describe, expect, it } from 'vitest'
import {
  getActiveMailServer,
  getStatePath,
  isTestServerOn,
} from './testMailServer'

const REAL: EmailSettings = {
  ...DEFAULT_SETTINGS.email,
  smtpHost: 'smtp.example.com',
  smtpPort: 465,
  smtpSecurity: 'tls',
  smtpUser: 'user',
  smtpPassword: 'secret',
  fromAddress: 'rewind@example.com',
  fromName: 'Rewind',
  testServerHost: 'mailcatcher.local',
  testServerPort: 1025,
}
const TEST: EmailSettings = { ...REAL, isTestServerActive: true }

describe('getActiveMailServer', () => {
  it('is the real server while the test one is off', () => {
    expect(getActiveMailServer(REAL)).toBe(REAL)
  })

  it('is the test server, in the clear and without a login, while it is on', () => {
    expect(getActiveMailServer(TEST)).toEqual({
      smtpHost: 'mailcatcher.local',
      smtpPort: 1025,
      smtpSecurity: 'none',
      smtpUser: '',
      smtpPassword: '',
      fromAddress: 'rewind@example.com',
      fromName: 'Rewind',
    })
  })

  it('has a sender of its own when the real server has none', () => {
    expect(
      getActiveMailServer({ ...TEST, fromAddress: '' }).fromAddress,
    ).toBeTruthy()
  })

  it('stays the real server when the test one has no host', () => {
    const email = { ...TEST, testServerHost: '' }

    expect(isTestServerOn(email)).toBe(false)
    expect(getActiveMailServer(email)).toBe(email)
  })
})

describe('getStatePath', () => {
  it('keeps a file of its own for the test server', () => {
    expect(getStatePath('/app/config/newsletter.json', REAL)).toBe(
      '/app/config/newsletter.json',
    )
    expect(getStatePath('/app/config/newsletter.json', TEST)).toBe(
      '/app/config/newsletter.test.json',
    )
  })
})
