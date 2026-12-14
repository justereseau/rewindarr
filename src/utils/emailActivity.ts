// Fork: what the emails did, one line per event in `config/email-activity.jsonl`:
// who they were sent to, whether the send worked, and when a reader opened
// the email (its tracking pixel) or its link

import fs from 'fs/promises'
import path from 'path'
import { getErrorCode } from './files'

export const EMAIL_ACTIVITY_PATH = path.join(
  process.cwd(),
  'config/email-activity.jsonl',
)

export type ActivityKind = 'sent' | 'failed' | 'email-opened' | 'link-opened'

// What an email is: the Rewind invite, the newsletter, or the settings' test
export type ActivityEmail = 'invite' | 'newsletter' | 'test'

export type ActivityEvent = {
  // ISO 8601
  at: string
  kind: ActivityKind
  // Empty for the settings' test email, which is for no user
  userId: string
  email?: ActivityEmail
  // The invite's edition
  year?: number | null
  // The visitor's address, from the header set in the general settings
  ip?: string
  userAgent?: string
  // A send through the test server, which reaches nobody
  isTestServer?: boolean
  // Why a send failed
  error?: string
}

// How soon the same reader opening the same thing again isn't a new event:
// mail apps and link previews load it several times in a row
const REPEAT_WINDOW_MS = 5 * 60 * 1000
const globalForActivity = globalThis as typeof globalThis & {
  rewindarrActivitySeen?: Map<string, number>
}

function isRepeat(event: Omit<ActivityEvent, 'at'>, now: number): boolean {
  if (event.kind !== 'email-opened' && event.kind !== 'link-opened') {
    return false
  }

  const seen = (globalForActivity.rewindarrActivitySeen ??= new Map())
  const key = [event.kind, event.userId, event.email, event.ip].join('|')
  const last = seen.get(key)

  if (last !== undefined && now - last < REPEAT_WINDOW_MS) {
    return true
  }

  seen.set(key, now)

  return false
}

// Never throws: an event that can't be written must not break an email or a
// page
export async function recordActivity(
  event: Omit<ActivityEvent, 'at'>,
  now: Date = new Date(),
): Promise<void> {
  try {
    if (isRepeat(event, now.getTime())) {
      return
    }

    const line: ActivityEvent = { at: now.toISOString(), ...event }

    await fs.appendFile(EMAIL_ACTIVITY_PATH, `${JSON.stringify(line)}\n`)

    // The opens are logged too, with the address they came from
    if (event.kind === 'email-opened' || event.kind === 'link-opened') {
      console.log(
        `[ACTIVITY] - ${event.kind}: user ${event.userId || '-'}${event.email ? `, ${event.email}` : ''}${event.ip ? `, from ${event.ip}` : ''}`,
      )
    }
  } catch (error) {
    console.error('[ACTIVITY] - Unable to record an event!', error)
  }
}

// Oldest first. A line that can't be read is left out.
export async function readActivity(): Promise<ActivityEvent[]> {
  let content: string

  try {
    content = await fs.readFile(EMAIL_ACTIVITY_PATH, 'utf-8')
  } catch (error) {
    if (getErrorCode(error) !== 'ENOENT') {
      console.error('[ACTIVITY] - Unable to read the activity!', error)
    }

    return []
  }

  return content.split('\n').flatMap((line) => {
    try {
      return line ? [JSON.parse(line) as ActivityEvent] : []
    } catch {
      return []
    }
  })
}

type Count = { count: number; last: string | null }

export type UserActivity = {
  // The last invite that reached the mail server, by edition: a send through
  // the test server counts for nothing
  inviteSentAt: Record<number, string>
  // When the last email of any kind went out, through the mail server
  lastSentAt: string | null
  lastFailedAt: string | null
  emailOpened: Count
  linkOpened: Count
}

function emptyActivity(): UserActivity {
  return {
    inviteSentAt: {},
    lastSentAt: null,
    lastFailedAt: null,
    emailOpened: { count: 0, last: null },
    linkOpened: { count: 0, last: null },
  }
}

function count(value: Count, at: string): Count {
  return { count: value.count + 1, last: at }
}

// Each user's activity, without the events from the addresses to ignore, such
// as the admin's own. The settings' test email belongs to no user.
export function summarizeActivity(
  events: ActivityEvent[],
  ignoredIps: string[] = [],
): Map<string, UserActivity> {
  const users = new Map<string, UserActivity>()

  for (const event of events) {
    if (!event.userId || (event.ip && ignoredIps.includes(event.ip))) {
      continue
    }

    const activity = users.get(event.userId) ?? emptyActivity()

    if (event.kind === 'sent' && !event.isTestServer) {
      activity.lastSentAt = event.at

      if (event.email === 'invite' && event.year != null) {
        activity.inviteSentAt[event.year] = event.at
      }
    } else if (event.kind === 'failed' && !event.isTestServer) {
      activity.lastFailedAt = event.at
    } else if (event.kind === 'email-opened') {
      activity.emailOpened = count(activity.emailOpened, event.at)
    } else if (event.kind === 'link-opened') {
      activity.linkOpened = count(activity.linkOpened, event.at)
    }

    users.set(event.userId, activity)
  }

  return users
}
