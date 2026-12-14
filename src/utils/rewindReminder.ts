// Fork: what someone who played nothing in the edition gets in place of their
// Rewind invite, a reminder that their access is still there

import type { Settings } from '@/types/settings'
import type { BuiltEmail } from './emailContent'
import { renderEmail } from './emailHtml'
import type { EmailIntl } from './emailIntl'
import type { EmailRecipient } from './emailRecipients'
import { getSeerrReminder } from './seerrReminder'

type Props = {
  settings: Settings
  intl: EmailIntl
  recipient: EmailRecipient
  // Where the button leads
  appUrl: string
  // As the other emails have them
  branding: { serverName: string; logoUrl: string | null }
  unsubscribeUrl: string | null
  headers: Record<string, string> | undefined
  // The edition, null for the periods that have none
  year: number | null
}

export function buildAccessReminderEmail({
  settings,
  intl,
  recipient,
  appUrl,
  branding,
  unsubscribeUrl,
  headers,
  year,
}: Props): BuiltEmail {
  const { t } = intl
  const { serverName, logoUrl } = branding
  const values = { name: recipient.name, server: serverName }
  const subject = t('Fork.ReminderEmail.subject', values)
  const { html, text } = renderEmail({
    locale: intl.locale,
    subject,
    preheader: t('Fork.ReminderEmail.preheader'),
    serverName,
    logoUrl,
    panels: [
      [
        {
          type: 'eyebrow',
          text:
            year === null
              ? t('Email.Rewind.eyebrow')
              : t('Email.Rewind.eyebrowYear', { year }),
        },
        { type: 'title', text: t('Fork.ReminderEmail.title', values) },
        { type: 'paragraph', text: t('Fork.ReminderEmail.intro', values) },
        {
          type: 'button',
          href: appUrl,
          label: t('Fork.ReminderEmail.button', values),
        },
      ],
      ...getSeerrReminder(settings, t),
    ],
    footerLink: unsubscribeUrl
      ? { href: unsubscribeUrl, label: t('Email.Rewind.unsubscribe') }
      : undefined,
  })

  return {
    status: 'ready',
    email: { to: recipient.address, subject, html, text, headers },
  }
}
