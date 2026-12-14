import fs from 'fs/promises'
// Fork
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ActivityEvent,
  recordActivity,
  summarizeActivity,
} from './emailActivity'

vi.mock('fs/promises', () => ({
  default: { appendFile: vi.fn(async () => undefined), readFile: vi.fn() },
}))

function event(fields: Partial<ActivityEvent>): ActivityEvent {
  return {
    at: '2026-12-14T01:00:00.000Z',
    kind: 'sent',
    userId: '1',
    ...fields,
  }
}

describe('summarizeActivity', () => {
  it('counts what reached the mail server, by edition', () => {
    const users = summarizeActivity([
      event({ email: 'invite', year: 2026 }),
      event({ email: 'invite', year: 2026, isTestServer: true, userId: '2' }),
    ])

    expect(users.get('1')?.inviteSentAt).toEqual({
      2026: '2026-12-14T01:00:00.000Z',
    })
    expect(users.get('2')?.inviteSentAt).toEqual({})
  })

  it('counts the opens of the email and of the link', () => {
    const users = summarizeActivity([
      event({ kind: 'email-opened', at: '2026-12-14T02:00:00.000Z' }),
      event({ kind: 'email-opened', at: '2026-12-14T03:00:00.000Z' }),
      event({ kind: 'link-opened', at: '2026-12-14T04:00:00.000Z' }),
    ])

    expect(users.get('1')).toMatchObject({
      emailOpened: { count: 2, last: '2026-12-14T03:00:00.000Z' },
      linkOpened: { count: 1, last: '2026-12-14T04:00:00.000Z' },
    })
  })

  it('leaves out the addresses to ignore and the events of no user', () => {
    const users = summarizeActivity(
      [
        event({ kind: 'link-opened', ip: '203.0.113.7' }),
        event({ kind: 'sent', userId: '' }),
      ],
      ['203.0.113.7'],
    )

    expect(users.size).toBe(0)
  })
})

describe('recordActivity', () => {
  beforeEach(() => {
    vi.mocked(fs.appendFile).mockClear()
  })

  it('writes a line, and not the same open again within minutes', async () => {
    const open = {
      kind: 'link-opened',
      userId: 'repeat',
      ip: '198.51.100.1',
    } as const
    const now = new Date('2026-12-14T01:00:00.000Z')

    await recordActivity(open, now)
    await recordActivity(open, new Date(now.getTime() + 60_000))
    await recordActivity(open, new Date(now.getTime() + 10 * 60_000))

    expect(fs.appendFile).toHaveBeenCalledTimes(2)
  })

  it('never throws', async () => {
    vi.mocked(fs.appendFile).mockRejectedValueOnce(new Error('disk full'))

    await expect(
      recordActivity({ kind: 'sent', userId: '1' }),
    ).resolves.toBeUndefined()
  })
})
