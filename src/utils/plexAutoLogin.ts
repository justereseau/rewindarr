export const PLEX_AUTO_LOGIN_KEY = 'plexAutoLoginAttempted'

type AutoLoginState = {
  isEnabled: boolean
  mediaServerType: string
  isSessionLoading: boolean
  isLoggedIn: boolean
  // The setup isn't finished, so there's nothing to sign in to yet
  hasMissingSetting: boolean
  // Plex sent the viewer back and the sign-in is being finished
  hasPlexPinId: boolean
  hasError: boolean
  isLoading: boolean
  hasAttempted: boolean
}

// One automatic try per browser tab session: Plex's own cancel, a back
// navigation or a failure must land on the page and not send the viewer to
// Plex again.
export function shouldAutoLogin(state: AutoLoginState): boolean {
  return (
    state.isEnabled &&
    state.mediaServerType === 'plex' &&
    !state.isSessionLoading &&
    !state.isLoggedIn &&
    !state.hasMissingSetting &&
    !state.hasPlexPinId &&
    !state.hasError &&
    !state.isLoading &&
    !state.hasAttempted
  )
}

// Storage can be unavailable (private mode, blocked cookies). Then it counts
// as attempted, so that nothing can loop.
export function hasAutoLoginAttempted(
  storage: Pick<Storage, 'getItem'> | undefined = safeStorage(),
): boolean {
  try {
    return !storage || storage.getItem(PLEX_AUTO_LOGIN_KEY) !== null
  } catch {
    return true
  }
}

export function markAutoLoginAttempted(
  storage: Pick<Storage, 'setItem'> | undefined = safeStorage(),
) {
  try {
    storage?.setItem(PLEX_AUTO_LOGIN_KEY, '1')
  } catch {
    // Nothing to do
  }
}

export function clearAutoLoginAttempt(
  storage: Pick<Storage, 'removeItem'> | undefined = safeStorage(),
) {
  try {
    storage?.removeItem(PLEX_AUTO_LOGIN_KEY)
  } catch {
    // Nothing to do
  }
}

function safeStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.sessionStorage
  } catch {
    return undefined
  }
}
