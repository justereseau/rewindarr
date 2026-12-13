'use server'

// Fork: the Rewind invites of the latest edition didn't go out after all, so
// their release day's send is due again

import { canManageEmail } from '@/lib/access'
import {
  forgetRewindEmailsHandled,
  readRewindEmailsState,
} from '@/utils/rewindRelease'
import { getTranslations } from 'next-intl/server'
import { SendActionResult } from './sendEmails'

// The release day's send holds the same lock, and would mark the edition
// again when it ends
const globalForRewindEmails = globalThis as typeof globalThis & {
  rewindarrRewindEmails?: { isRunning: boolean }
}

export async function markRewindNotSent(): Promise<SendActionResult> {
  const t = await getTranslations('Fork.MarkNotSent')
  const tSend = await getTranslations('Fork.SendRewindNow')
  const tSettings = await getTranslations('Settings')

  if (!(await canManageEmail())) {
    return { status: 'error', message: t('notAllowed') }
  }

  if (globalForRewindEmails.rewindarrRewindEmails?.isRunning) {
    return { status: 'error', message: tSend('alreadyRunning') }
  }

  try {
    const { handledYear } = await readRewindEmailsState()

    // Nothing to forget, so the page was out of date
    if (handledYear === null) {
      return { status: 'error', message: tSettings('genericError') }
    }

    await forgetRewindEmailsHandled()

    return { status: 'success', message: t('done', { year: handledYear }) }
  } catch (error) {
    console.error(
      '[REWIND EMAILS] - Unable to mark the invites as unsent!',
      error,
    )

    return { status: 'error', message: tSettings('genericError') }
  }
}
