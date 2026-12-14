// Fork: the pure parts of the picker that sends the Rewind invite to chosen
// users, from the email settings: who it lists, what it says of each, and how
// the quick buttons and the plays filter choose

import type { UserActivity } from './emailActivity'
import type { EmailRecipient } from './emailRecipients'

type Count = { count: number; last: string | null }

// What the picker knows of one invited user. Never their address.
export type PickerUser = {
  id: string
  name: string
  // ISO 8601, when the invite of the edition reached the mail server, or null
  // when there is no record of it
  sentAt: string | null
  emailOpened: Count
  linkOpened: Count
}

// Who played something in the edition, which only the plays say, so it is read
// when the filter is first used
export type PlaysByUser = { noPlays: string[]; hasPlays: string[] }

export type PlaysFilter = 'all' | 'noPlays' | 'hasPlays'

export type SelectionMode = 'notReceived' | 'received' | 'all' | 'none'

const NO_COUNT: Count = { count: 0, last: null }

// The users an invite can go to: invited, with an address somewhere to send to
export function getInvitable(recipients: EmailRecipient[]): EmailRecipient[] {
  return recipients.filter(({ address, isInvited }) => address && isInvited)
}

// Each invitable user with the state of the edition's invite, by name as the
// recipients are
export function buildPickerUsers(
  recipients: EmailRecipient[],
  activity: Map<string, UserActivity>,
  year: number,
): PickerUser[] {
  return getInvitable(recipients).map(({ id, name }) => {
    const user = activity.get(id)

    return {
      id,
      name,
      sentAt: user?.inviteSentAt[year] ?? null,
      emailOpened: user?.emailOpened ?? NO_COUNT,
      linkOpened: user?.linkOpened ?? NO_COUNT,
    }
  })
}

// The users the plays filter leaves. Before the plays are known, only `all`
// shows anyone; a user the plays don't mention is in neither of the others.
export function filterByPlays(
  users: PickerUser[],
  filter: PlaysFilter,
  plays: PlaysByUser | null,
): PickerUser[] {
  if (filter === 'all') {
    return users
  }

  if (!plays) {
    return []
  }

  const ids = new Set(filter === 'noPlays' ? plays.noPlays : plays.hasPlays)

  return users.filter(({ id }) => ids.has(id))
}

// What a quick button picks among the users shown
export function selectUsers(
  shown: PickerUser[],
  mode: SelectionMode,
): string[] {
  switch (mode) {
    case 'notReceived':
      return shown.filter(({ sentAt }) => !sentAt).map(({ id }) => id)
    case 'received':
      return shown.filter(({ sentAt }) => sentAt).map(({ id }) => id)
    case 'all':
      return shown.map(({ id }) => id)
    case 'none':
      return []
  }
}

// What stays picked when the list shrinks: nobody out of sight, so what the
// confirmation names is what the list shows
export function keepShown(selected: string[], shown: PickerUser[]): string[] {
  const ids = new Set(shown.map(({ id }) => id))

  return selected.filter((id) => ids.has(id))
}

// Switches one user, keeping the order of the list
export function toggleUser(
  selected: string[],
  users: PickerUser[],
  userId: string,
  isSelected: boolean,
): string[] {
  const picked = new Set(selected)

  if (isSelected) {
    picked.add(userId)
  } else {
    picked.delete(userId)
  }

  return users.filter(({ id }) => picked.has(id)).map(({ id }) => id)
}

// The recipients an asked-for list of users comes to, by their order: only
// invitable ones, each once, so a request can't reach anyone else
export function pickInvitable(
  recipients: EmailRecipient[],
  userIds: unknown,
): EmailRecipient[] {
  if (!Array.isArray(userIds)) {
    return []
  }

  const asked = new Set(userIds.filter((id) => typeof id === 'string'))

  return getInvitable(recipients).filter(({ id }) => asked.has(id))
}
