'use client'

// Fork: a reminder, to the users who played nothing in the edition, that their
// access is still there. Names who gets it before it goes out.

import { toastQueue } from '@/components/Toasts'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import {
  previewRewindReminder,
  sendRewindReminder,
} from '../_actions/sendRewindReminder'

type Props = {
  // Without a mail server there's nothing to send with
  isDisabled: boolean
  // Whether the emails go to the test server, which the question names
  isTestServer: boolean
}

export default function SendRewindReminder({
  isDisabled,
  isTestServer,
}: Props) {
  const t = useTranslations('Fork.Reminder')
  const tSettings = useTranslations('Settings')
  const router = useRouter()
  // Who would get it, once the question is up
  const [names, setNames] = useState<string[] | null>(null)
  const [isWorking, startWorking] = useTransition()

  function fail(message: string) {
    toastQueue.add({ message, status: 'error' })
  }

  function check() {
    startWorking(async () => {
      const result = await previewRewindReminder().catch(() => ({
        status: 'error' as const,
        message: tSettings('genericError'),
      }))

      if (result.status === 'success') {
        setNames(result.names)
      } else {
        fail(result.message)
      }
    })
  }

  function send() {
    startWorking(async () => {
      const result = await sendRewindReminder().catch(() => ({
        status: 'error' as const,
        message: tSettings('genericError'),
      }))

      setNames(null)
      toastQueue.add(
        { message: result.message, status: result.status },
        // Errors stay until dismissed, so they can be read
        result.status === 'success' ? { timeout: 5000 } : undefined,
      )
      router.refresh()
    })
  }

  return (
    <div className='grid gap-2'>
      <div className='flex flex-wrap gap-2'>
        {names ? (
          <>
            <button
              type='button'
              className='button button-sm'
              onClick={send}
              disabled={isWorking}
            >
              {t('confirm')}
            </button>
            <button
              type='button'
              className='button button-sm button--glass'
              onClick={() => setNames(null)}
              disabled={isWorking}
            >
              {t('cancel')}
            </button>
          </>
        ) : (
          <button
            type='button'
            className='button button-sm button--glass'
            onClick={check}
            disabled={isDisabled || isWorking}
          >
            {isWorking ? t('checking') : t('button')}
          </button>
        )}
      </div>
      {names && (
        <div className='grid gap-1 text-sm text-neutral-300'>
          <p>
            {t(isTestServer ? 'confirmQuestionTest' : 'confirmQuestion', {
              count: names.length,
            })}
          </p>
          <p className='text-neutral-400'>{names.join(', ')}</p>
        </div>
      )}
    </div>
  )
}
