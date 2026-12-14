// Fork: the tracking pixel of the emails, a 1x1 picture whose address is signed
// for one user and one kind of email, so only the app can make one that counts

import { createHmac, timingSafeEqual } from 'crypto'
import { ActivityEmail } from './emailActivity'
import { toAppUrl } from './emailLinks'

export const OPEN_PIXEL_PATH = '/api/email/open'

const ACTIVITY_EMAILS: readonly ActivityEmail[] = [
  'invite',
  'newsletter',
  'test',
]
const KEY_BYTES = 16

export function readActivityEmail(value: unknown): ActivityEmail | null {
  return ACTIVITY_EMAILS.find((email) => email === value) ?? null
}

function signOpen(userId: string, email: ActivityEmail): Buffer | null {
  const secret = process.env.NEXTAUTH_SECRET

  if (!secret) {
    return null
  }

  return createHmac('sha256', secret)
    .update(`email-open:${email}:${userId}`)
    .digest()
    .subarray(0, KEY_BYTES)
}

// Null without a secret to sign with. The settings' test email has no user.
export function getOpenPixelUrl(
  appUrl: string,
  userId: string,
  email: ActivityEmail,
): string | null {
  const key = signOpen(userId, email)

  if (!key) {
    return null
  }

  const params = new URLSearchParams({
    userId,
    email,
    key: key.toString('base64url'),
  })

  return toAppUrl(appUrl, `${OPEN_PIXEL_PATH}?${params}`)
}

export function isOpenKey(
  userId: string,
  email: ActivityEmail,
  key: unknown,
): boolean {
  const signature = signOpen(userId, email)

  if (!signature || typeof key !== 'string') {
    return false
  }

  const given = Buffer.from(key, 'base64url')

  return given.length === signature.length && timingSafeEqual(given, signature)
}

// The smallest transparent GIF
export const PIXEL_GIF = Buffer.from(
  'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  'base64',
)
