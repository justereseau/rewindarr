'use server'

// Fork: sends the Rewind invite now to the users picked in the settings,
// rather than to everyone on the release day. The run is recorded like the
// release day's, so an edition that reached someone isn't sent again then.

import { canManageEmail } from '@/lib/access'
import { getEmailIntl } from '@/utils/emailIntl'
import { getEmailRecipients } from '@/utils/emailRecipients'
import { SendOutcome, sendRewindEmails } from '@/utils/emailSend'
import getSettings from '@/utils/getSettings'
import { isMailServerSet } from '@/utils/mailer'
import { getLatestEditionYear } from '@/utils/rewindPeriod'
import { pickInvitable } from '@/utils/rewindPicker'
import { recordRewindEmailsRun, RewindEmailsRun } from '@/utils/rewindRelease'
import { canSendReleaseEmails } from '@/utils/rewindReleaseSchedule'
import { getActiveMailServer } from '@/utils/testMailServer'
import { getTranslations } from 'next-intl/server'
import { SendActionResult } from './sendEmails'

// The release day's send holds the same lock, so the two never overlap
const globalForRewindEmails = globalThis as typeof globalThis & {
  rewindarrRewindEmails?: { isRunning: boolean }
}

// Only to users who are invited and have an address, whoever is asked for. The
// edition is the one Rewind shows now.
export async function sendRewindToUsers(
  userIds: string[],
): Promise<SendActionResult> {
  const tEmail = await getTranslations('Settings.Email')
  const t = await getTranslations('Fork.RewindPicker')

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
    const recipientIds = pickInvitable(
      await getEmailRecipients(settings),
      userIds,
    ).map(({ id }) => id)

    if (!recipientIds.length) {
      return { status: 'error', message: t('nobody') }
    }

    const intl = await getEmailIntl(settings.email.locale)
    const year = getLatestEditionYear(settings, intl.timeZone)
    const report = await sendRewindEmails(settings, recipientIds)
    const at = new Date().toISOString()

    if (report.status === 'error') {
      await recordRewindEmailsRun({
        at,
        year,
        sent: 0,
        failed: 0,
        skipped: 0,
        error: report.error,
      })

      return { status: 'error', message: tEmail(report.error) }
    }

    const count = (status: SendOutcome['status']) =>
      report.outcomes.filter((outcome) => outcome.status === status).length
    const run: RewindEmailsRun = {
      at,
      year,
      sent: count('sent'),
      failed: count('failed'),
      skipped: count('skipped'),
    }

    await recordRewindEmailsRun(run)
    console.log(
      '[REWIND EMAILS] - Sent from the settings: %d sent, %d failed, %d skipped.',
      run.sent,
      run.failed,
      run.skipped,
    )

    return {
      status: run.failed || !run.sent ? 'error' : 'success',
      message: tEmail('sendSummary', {
        sent: run.sent,
        failed: run.failed,
        skipped: run.skipped,
      }),
      outcomes: report.outcomes,
    }
  } catch (error) {
    console.error('[REWIND EMAILS] - Unable to send the invites!', error)

    return { status: 'error', message: tEmail('sendFailed') }
  } finally {
    lock.isRunning = false
  }
}
