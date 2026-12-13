// Fork: a reminder that requests go through Seerr, as a panel of its own
// under the emails' content

import { Settings } from '@/types/settings'
import { EmailBlock } from './emailHtml'
import { EmailIntl } from './emailIntl'
import { isSeerrActive } from './historyRequests'

// No panel unless Seerr is set up and has an address readers can open
export function getSeerrReminder(
  settings: Settings,
  t: EmailIntl['t'],
): EmailBlock[][] {
  const url = settings.email.seerrPublicUrl

  if (!url || !isSeerrActive(settings)) {
    return []
  }

  return [
    [
      { type: 'heading', text: t('Fork.SeerrReminder.heading') },
      { type: 'paragraph', text: t('Fork.SeerrReminder.text') },
      { type: 'button', href: url, label: t('Fork.SeerrReminder.button') },
    ],
  ]
}
