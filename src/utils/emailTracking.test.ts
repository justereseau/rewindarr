// Fork
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { getOpenPixelUrl, isOpenKey, readActivityEmail } from './emailTracking'

const APP_URL = 'https://rewind.example.com'

describe('the tracking pixel', () => {
  beforeEach(() => {
    process.env.NEXTAUTH_SECRET = 'test-secret'
  })

  afterEach(() => {
    delete process.env.NEXTAUTH_SECRET
  })

  function keyOf(url: string | null): string {
    return new URL(url ?? '').searchParams.get('key') ?? ''
  }

  it('points to the app, signed for a user and a kind of email', () => {
    const url = getOpenPixelUrl(APP_URL, '42', 'invite')
    const parsed = new URL(url ?? '')

    expect(parsed.origin).toBe(APP_URL)
    expect(parsed.pathname).toBe('/api/email/open')
    expect(parsed.searchParams.get('userId')).toBe('42')
    expect(parsed.searchParams.get('email')).toBe('invite')
    expect(isOpenKey('42', 'invite', keyOf(url))).toBe(true)
  })

  it('counts for nobody else, and for no other email', () => {
    const key = keyOf(getOpenPixelUrl(APP_URL, '42', 'invite'))

    expect(isOpenKey('43', 'invite', key)).toBe(false)
    expect(isOpenKey('42', 'newsletter', key)).toBe(false)
    expect(isOpenKey('42', 'invite', 'forged')).toBe(false)
    expect(isOpenKey('42', 'invite', null)).toBe(false)
  })

  it('signs the settings test email, which has no user', () => {
    const key = keyOf(getOpenPixelUrl(APP_URL, '', 'test'))

    expect(isOpenKey('', 'test', key)).toBe(true)
  })

  it('is left out without a secret to sign with', () => {
    delete process.env.NEXTAUTH_SECRET

    expect(getOpenPixelUrl(APP_URL, '42', 'invite')).toBeNull()
  })

  it('knows the kinds of email', () => {
    expect(readActivityEmail('newsletter')).toBe('newsletter')
    expect(readActivityEmail('other')).toBeNull()
  })
})
