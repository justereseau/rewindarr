'use client'

// Fork: marks the latest edition's invites as not sent, so the release day's
// send is due again. Asks first, as it can send them within minutes.

import { toastQueue } from '@/components/Toasts'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { markRewindNotSent } from '../_actions/markRewindNotSent'

type Props = {
  // The edition marked as sent
  year: number
  // Whether the emails go to the test server, which the question names
  isTestServer: boolean
}

export default function MarkRewindNotSent({ year, isTestServer }: Props) {
  const t = useTranslations('Fork.MarkNotSent')
  const tSettings = useTranslations('Settings')
  const router = useRouter()
  const [isConfirming, setIsConfirming] = useState(false)
  const [isMarking, startMarking] = useTransition()

  function mark() {
    startMarking(async () => {
      const result = await markRewindNotSent().catch(() => ({
        status: 'error' as const,
        message: tSettings('genericError'),
      }))

      setIsConfirming(false)
      toastQueue.add(
        { message: result.message, status: result.status },
        // Errors stay until dismissed, so they can be read
        result.status === 'success' ? { timeout: 5000 } : undefined,
      )
      // The next send shows when it's due
      router.refresh()
    })
  }

  return (
    <div className='grid gap-2'>
      <p className='text-sm text-neutral-400'>{t('status', { year })}</p>
      <div className='flex flex-wrap gap-2'>
        {isConfirming ? (
          <>
            <button
              type='button'
              className='button button-sm'
              onClick={mark}
              disabled={isMarking}
            >
              {t('confirm')}
            </button>
            <button
              type='button'
              className='button button-sm button--glass'
              onClick={() => setIsConfirming(false)}
              disabled={isMarking}
            >
              {t('cancel')}
            </button>
          </>
        ) : (
          <button
            type='button'
            className='button button-sm button--glass'
            onClick={() => setIsConfirming(true)}
          >
            {t('button')}
          </button>
        )}
      </div>
      {isConfirming && (
        <p className='text-sm text-neutral-300'>
          {t(isTestServer ? 'confirmQuestionTest' : 'confirmQuestion', {
            year,
          })}
        </p>
      )}
    </div>
  )
}
