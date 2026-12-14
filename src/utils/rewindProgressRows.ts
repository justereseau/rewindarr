// Fork: the reading progress with each user's name, for the admin page and its
// API route

import { readProgress, UserProgress } from './rewindProgress'
import { getRewindUserName } from './rewindUser'
import { getUsers } from './statsSource'

export type ProgressRow = UserProgress & { name: string }

export type ProgressEdition = { period: string; users: ProgressRow[] }

// A user the source can't name, or can't be reached for, shows by ID
export async function getProgressEditions(): Promise<ProgressEdition[]> {
  const editions = await readProgress()
  const names = await getUsers()
    .then(
      (users) =>
        new Map(users.map((u) => [String(u.user_id), getRewindUserName(u)])),
    )
    .catch(() => new Map<string, string>())

  return editions.map(({ period, users }) => ({
    period,
    users: users.map((user) => ({
      ...user,
      name: names.get(user.userId) || user.userId,
    })),
  }))
}
