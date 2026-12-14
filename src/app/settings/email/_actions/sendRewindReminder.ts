'use server'

// Fork: the Rewind invite, alone, to the users who played nothing in the
// edition, whom the first send skipped. It is the same email as everyone's and
// is never recorded as the release day's send.

import { canManageEmail } from '@/lib/access'
import { getEmailRecipients } from '@/utils/emailRecipients'
import { SendOutcome, sendRewindEmails } from '@/utils/emailSend'
import getSettings from '@/utils/getSettings'
import { isMailServerSet } from '@/utils/mailer'
import { canSendReleaseEmails } from '@/utils/rewindReleaseSchedule'
import { getActiveMailServer } from '@/utils/testMailServer'
import { getTranslations } from 'next-intl/server'
import { SendActionResult } from './sendEmails'

// The release day's send holds the same lock, so the two never overlap
const globalForRewindEmails = globalThis as typeof globalThis & {
  rewindarrRewindEmails?: { isRunning: boolean }
}

type Preview =
  | { status: 'success'; names: string[] }
  | { status: 'error'; message: string }

// The users the reminder would go to, without sending anything
export async function previewRewindReminder(): Promise<Preview> {
  const t = await getTranslations('Fork.Reminder')
  const outcomes = await run(true)

  if ('message' in outcomes) {
    return { status: 'error', message: outcomes.message }
  }

  const names = outcomes
    .filter(({ status }) => status === 'sent')
    .map(({ name }) => name)

  return names.length
    ? { status: 'success', names }
    : { status: 'error', message: t('nobody') }
}

export async function sendRewindReminder(): Promise<SendActionResult> {
  const t = await getTranslations('Fork.Reminder')
  const outcomes = await run(false)

  if ('message' in outcomes) {
    return { status: 'error', message: outcomes.message }
  }

  const count = (status: SendOutcome['status']) =>
    outcomes.filter((outcome) => outcome.status === status).length
  const sent = count('sent')
  const failed = count('failed')

  if (!sent && !failed) {
    return { status: 'error', message: t('nobody') }
  }

  console.log(
    '[REWIND EMAILS] - Invite sent to the users with no plays: %d sent, %d failed.',
    sent,
    failed,
  )

  return {
    status: failed || !sent ? 'error' : 'success',
    message: t('done', { sent, failed }),
    outcomes,
  }
}

async function run(
  isDryRun: boolean,
): Promise<SendOutcome[] | { message: string }> {
  const t = await getTranslations('Fork.Reminder')
  const tEmail = await getTranslations('Settings.Email')
  const tSend = await getTranslations('Fork.SendRewindNow')
  const tSettings = await getTranslations('Settings')

  if (!(await canManageEmail())) {
    return { message: t('notAllowed') }
  }

  const settings = getSettings()

  if (!canSendReleaseEmails(settings)) {
    return { message: tEmail('rewindNotShared') }
  }

  if (!isMailServerSet(getActiveMailServer(settings.email))) {
    return { message: tEmail('mailServerMissing') }
  }

  const lock = (globalForRewindEmails.rewindarrRewindEmails ??= {
    isRunning: false,
  })

  if (lock.isRunning) {
    return { message: tSend('alreadyRunning') }
  }

  lock.isRunning = true

  try {
    const userIds = (await getEmailRecipients(settings))
      .filter(({ address, isInvited }) => address && isInvited)
      .map(({ id }) => id)
    const report = await sendRewindEmails(settings, userIds, {
      inactiveOnly: true,
      isDryRun,
    })

    return report.status === 'error'
      ? { message: tEmail(report.error) }
      : report.outcomes
  } catch (error) {
    console.error('[REWIND EMAILS] - Unable to send the reminder!', error)

    return { message: tSettings('genericError') }
  } finally {
    lock.isRunning = false
  }
}
