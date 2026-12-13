import { describe, expect, it } from 'vitest'
import {
  clearAutoLoginAttempt,
  hasAutoLoginAttempted,
  markAutoLoginAttempted,
  shouldAutoLogin,
} from './plexAutoLogin'

const base = {
  isEnabled: true,
  mediaServerType: 'plex',
  isSessionLoading: false,
  isLoggedIn: false,
  hasMissingSetting: false,
  hasPlexPinId: false,
  hasError: false,
  isLoading: false,
  hasAttempted: false,
}

function memoryStorage() {
  const data = new Map<string, string>()

  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }
}

describe('shouldAutoLogin', () => {
  it('starts for a signed-out visitor with the setting on', () => {
    expect(shouldAutoLogin(base)).toBe(true)
  })

  it.each([
    ['setting off', { isEnabled: false }],
    ['Jellyfin', { mediaServerType: 'jellyfin' }],
    ['session loading', { isSessionLoading: true }],
    ['signed in', { isLoggedIn: true }],
    ['setup unfinished', { hasMissingSetting: true }],
    ['Plex returned', { hasPlexPinId: true }],
    ['login error', { hasError: true }],
    ['already loading', { isLoading: true }],
    ['already attempted', { hasAttempted: true }],
  ])('does not start with %s', (_name, override) => {
    expect(shouldAutoLogin({ ...base, ...override })).toBe(false)
  })
})

describe('attempt flag', () => {
  it('is set once and cleared', () => {
    const storage = memoryStorage()

    expect(hasAutoLoginAttempted(storage)).toBe(false)
    markAutoLoginAttempted(storage)
    expect(hasAutoLoginAttempted(storage)).toBe(true)
    clearAutoLoginAttempt(storage)
    expect(hasAutoLoginAttempted(storage)).toBe(false)
  })

  it('counts as attempted when storage is unavailable or throws', () => {
    expect(hasAutoLoginAttempted(undefined)).toBe(true)
    expect(
      hasAutoLoginAttempted({
        getItem: () => {
          throw new Error('blocked')
        },
      }),
    ).toBe(true)
  })
})
