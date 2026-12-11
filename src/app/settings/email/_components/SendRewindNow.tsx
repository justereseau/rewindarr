'use client'

// Fork: a preview of the Rewind invite, and a way to send the invites now
// rather than waiting for the release day

import { toastQueue } from '@/components/Toasts'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { sendRewindNow } from '../_actions/sendRewindNow'

type Props = {
  previewHref: string
  // Without a mail server there's nothing to send with
  isDisabled: boolean
}

export default function SendRewindNow({ previewHref, isDisabled }: Props) {
  const t = useTranslations('Fork.SendRewindNow')
  const tEmail = useTranslations('Settings.Email')
  const tSettings = useTranslations('Settings')
  const router = useRouter()
  const [isConfirming, setIsConfirming] = useState(false)
  const [isSending, startSending] = useTransition()

  function send() {
    startSending(async () => {
      const result = await sendRewindNow().catch(() => ({
        status: 'error' as const,
        message: tSettings('genericError'),
      }))

      setIsConfirming(false)
      toastQueue.add(
        { message: result.message, status: result.status },
        // Errors stay until dismissed, so they can be read
        result.status === 'success' ? { timeout: 5000 } : undefined,
      )
      // The last run shows how it went
      router.refresh()
    })
  }

  return (
    <div className='grid gap-2'>
      <div className='flex flex-wrap gap-2'>
        <a
          href={previewHref}
          target='_blank'
          className='button button-sm button--glass'
        >
          {tEmail('preview')}
        </a>
        {isConfirming ? (
          <>
            <button
              type='button'
              className='button button-sm'
              onClick={send}
              disabled={isSending}
            >
              {isSending ? tEmail('sending') : t('confirm')}
            </button>
            <button
              type='button'
              className='button button-sm button--glass'
              onClick={() => setIsConfirming(false)}
              disabled={isSending}
            >
              {t('cancel')}
            </button>
          </>
        ) : (
          <button
            type='button'
            className='button button-sm button--glass'
            onClick={() => setIsConfirming(true)}
            disabled={isDisabled}
          >
            {t('sendNow')}
          </button>
        )}
      </div>
      {isConfirming && (
        <p className='text-sm text-neutral-300'>{t('confirmQuestion')}</p>
      )}
    </div>
  )
}
