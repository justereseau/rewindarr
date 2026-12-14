'use server'

// Fork: who played something in the edition, for the invite picker's plays
// filter. A dry run of the invite for the users with no plays: nothing goes
// out, and the ones it would go to are those with no plays.

import { canManageEmail } from '@/lib/access'
import { getEmailRecipients } from '@/utils/emailRecipients'
import { sendRewindEmails } from '@/utils/emailSend'
import getSettings from '@/utils/getSettings'
import { isMailServerSet } from '@/utils/mailer'
import { getInvitable, PlaysByUser } from '@/utils/rewindPicker'
import { canSendReleaseEmails } from '@/utils/rewindReleaseSchedule'
import { getActiveMailServer } from '@/utils/testMailServer'
import { getTranslations } from 'next-intl/server'

// The release day's send holds the same lock, so the two never overlap
const globalForRewindEmails = globalThis as typeof globalThis & {
  rewindarrRewindEmails?: { isRunning: boolean }
}

export type PlaysResult =
  | ({ status: 'success' } & PlaysByUser)
  | { status: 'error'; message: string }

export async function readRewindPlays(): Promise<PlaysResult> {
  const t = await getTranslations('Fork.RewindPicker')
  const tEmail = await getTranslations('Settings.Email')
  const tSettings = await getTranslations('Settings')

  if (!(await canManageEmail())) {
    return { status: 'error', message: t('notAllowed') }
  }

  const settings = getSettings()

  if (!canSendReleaseEmails(settings)) {
    return { status: 'error', message: tEmail('rewindNotShared') }
  }

  if (!isMailServerSet(getActiveMailServer(settings.email))) {
    return { status: 'error', message: tEmail('mailServerMissing') }
  }

  const lock = (globalForRewindEmails.rewindarrRewindEmails ??= {
    isRunning: false,
  })

  if (lock.isRunning) {
    return { status: 'error', message: t('alreadyRunning') }
  }

  lock.isRunning = true

  try {
    const ids = getInvitable(await getEmailRecipients(settings)).map(
      ({ id }) => id,
    )
    const report = await sendRewindEmails(settings, ids, {
      inactiveOnly: true,
      isDryRun: true,
    })

    if (report.status === 'error') {
      return { status: 'error', message: tEmail(report.error) }
    }

    // Ready to send means no plays; skipped for having some
    return {
      status: 'success',
      noPlays: report.outcomes
        .filter(({ status }) => status === 'sent')
        .map(({ userId }) => userId),
      hasPlays: report.outcomes
        .filter(
          ({ status, reason }) => status === 'skipped' && reason === 'hasPlays',
        )
        .map(({ userId }) => userId),
    }
  } catch (error) {
    console.error('[REWIND EMAILS] - Unable to read who has plays!', error)

    return { status: 'error', message: tSettings('genericError') }
  } finally {
    lock.isRunning = false
  }
}
