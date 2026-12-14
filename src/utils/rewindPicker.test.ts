// Fork
import { describe, expect, it } from 'vitest'
import { UserActivity } from './emailActivity'
import { EmailRecipient } from './emailRecipients'
import {
  buildPickerUsers,
  filterByPlays,
  keepShown,
  pickInvitable,
  PickerUser,
  selectUsers,
  toggleUser,
} from './rewindPicker'

function recipient(
  id: string,
  fields: Partial<EmailRecipient>,
): EmailRecipient {
  return {
    id,
    name: `User ${id}`,
    thumb: null,
    customAddress: '',
    foundAddress: '',
    address: `${id}@example.com`,
    isSubscribed: true,
    isInvited: true,
    ...fields,
  }
}

function activity(fields: Partial<UserActivity>): UserActivity {
  return {
    inviteSentAt: {},
    lastSentAt: null,
    lastFailedAt: null,
    emailOpened: { count: 0, last: null },
    linkOpened: { count: 0, last: null },
    ...fields,
  }
}

function user(id: string, sentAt: string | null): PickerUser {
  return {
    id,
    name: `User ${id}`,
    sentAt,
    emailOpened: { count: 0, last: null },
    linkOpened: { count: 0, last: null },
  }
}

const USERS = [
  user('1', '2026-12-14T09:00:00.000Z'),
  user('2', null),
  user('3', '2026-12-14T09:00:00.000Z'),
  user('4', null),
]

describe('buildPickerUsers', () => {
  const recipients = [
    recipient('1', {}),
    recipient('2', { address: '' }),
    recipient('3', { isInvited: false }),
    recipient('4', {}),
  ]

  it('lists the invited users with an address, in order', () => {
    const users = buildPickerUsers(recipients, new Map(), 2026)

    expect(users.map(({ id }) => id)).toEqual(['1', '4'])
  })

  it("reports the edition's invite and the opens, and no record without", () => {
    const users = buildPickerUsers(
      recipients,
      new Map([
        [
          '1',
          activity({
            inviteSentAt: { 2025: '2025-12-14T09:00:00.000Z', 2026: 'now' },
            emailOpened: { count: 2, last: 'last email' },
            linkOpened: { count: 1, last: 'last link' },
          }),
        ],
        ['4', activity({ inviteSentAt: { 2025: 'last year' } })],
      ]),
      2026,
    )

    expect(users[0]).toEqual({
      id: '1',
      name: 'User 1',
      sentAt: 'now',
      emailOpened: { count: 2, last: 'last email' },
      linkOpened: { count: 1, last: 'last link' },
    })
    expect(users[1].sentAt).toBeNull()
    expect(users[1].emailOpened.count).toBe(0)
  })

  it('never carries an address', () => {
    const [first] = buildPickerUsers(recipients, new Map(), 2026)

    expect(JSON.stringify(first)).not.toContain('@')
  })
})

describe('filterByPlays', () => {
  const plays = { noPlays: ['2'], hasPlays: ['1', '3'] }

  it('keeps everyone for all, with or without the plays', () => {
    expect(filterByPlays(USERS, 'all', null)).toBe(USERS)
    expect(filterByPlays(USERS, 'all', plays)).toBe(USERS)
  })

  it('keeps the ones the plays say, a user they leave out in none', () => {
    expect(filterByPlays(USERS, 'noPlays', plays).map((u) => u.id)).toEqual([
      '2',
    ])
    expect(filterByPlays(USERS, 'hasPlays', plays).map((u) => u.id)).toEqual([
      '1',
      '3',
    ])
  })

  it('shows nobody for a filter whose plays are not known yet', () => {
    expect(filterByPlays(USERS, 'noPlays', null)).toEqual([])
  })
})

describe('selectUsers', () => {
  it('picks by whether the invite was received, among those shown', () => {
    expect(selectUsers(USERS, 'notReceived')).toEqual(['2', '4'])
    expect(selectUsers(USERS, 'received')).toEqual(['1', '3'])
    expect(selectUsers(USERS.slice(0, 2), 'received')).toEqual(['1'])
  })

  it('picks all of them or none', () => {
    expect(selectUsers(USERS, 'all')).toEqual(['1', '2', '3', '4'])
    expect(selectUsers(USERS, 'none')).toEqual([])
  })
})

describe('the users skipped for having no plays', () => {
  it('are those with no plays among the ones who did not receive it', () => {
    const noPlays = filterByPlays(USERS, 'noPlays', {
      noPlays: ['1', '2', '4'],
      hasPlays: ['3'],
    })

    expect(selectUsers(noPlays, 'notReceived')).toEqual(['2', '4'])
  })
})

describe('keepShown', () => {
  it('drops the picked users no longer shown', () => {
    expect(keepShown(['1', '2', '4'], USERS.slice(0, 2))).toEqual(['1', '2'])
  })
})

describe('toggleUser', () => {
  it('adds and removes a user, in the list order', () => {
    expect(toggleUser(['3'], USERS, '1', true)).toEqual(['1', '3'])
    expect(toggleUser(['1', '3'], USERS, '1', false)).toEqual(['3'])
    expect(toggleUser(['3'], USERS, '3', true)).toEqual(['3'])
  })
})

describe('pickInvitable', () => {
  const recipients = [
    recipient('1', {}),
    recipient('2', { address: '' }),
    recipient('3', { isInvited: false }),
    recipient('4', {}),
  ]

  it('keeps only the invited users with an address among those asked for', () => {
    expect(
      pickInvitable(recipients, ['4', '3', '2', '1', '99']).map(({ id }) => id),
    ).toEqual(['1', '4'])
  })

  it('takes each once, whatever the request holds', () => {
    expect(
      pickInvitable(recipients, ['1', '1', 4, null]).map(({ id }) => id),
    ).toEqual(['1'])
    expect(pickInvitable(recipients, 'all')).toEqual([])
    expect(pickInvitable(recipients, [])).toEqual([])
  })
})
