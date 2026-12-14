// Fork: what the invite picker of the email settings is made of, read on the
// server

import { Settings } from '@/types/settings'
import { readActivity, summarizeActivity } from './emailActivity'
import { getEmailIntl } from './emailIntl'
import { getEmailRecipients } from './emailRecipients'
import { getLatestEditionYear } from './rewindPeriod'
import { buildPickerUsers, PickerUser } from './rewindPicker'

// The edition a send from the settings is for, and so the one the picker
// reports on: the one Rewind shows now
export async function getInviteEditionYear(
  settings: Settings,
): Promise<number> {
  const intl = await getEmailIntl(settings.email.locale)

  return getLatestEditionYear(settings, intl.timeZone)
}

export async function readPickerUsers(
  settings: Settings,
  year: number,
): Promise<PickerUser[]> {
  const [recipients, events] = await Promise.all([
    getEmailRecipients(settings),
    readActivity(),
  ])

  return buildPickerUsers(
    recipients,
    summarizeActivity(events, settings.email.ignoredIps),
    year,
  )
}
