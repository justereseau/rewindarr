'use client'

// Fork: a preview of the Rewind invite, and a picker to send it now to the
// users chosen, who got it already, and who played what. Names who gets it
// before it goes out.

import { toastQueue } from '@/components/Toasts'
import {
  filterByPlays,
  keepShown,
  PickerUser,
  PlaysByUser,
  PlaysFilter,
  SelectionMode,
  selectUsers,
  toggleUser,
} from '@/utils/rewindPicker'
import clsx from 'clsx'
import { useFormatter, useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { Suspense, use, useState, useTransition } from 'react'
import { Button, Checkbox } from 'react-aria-components'
import { readRewindPlays } from '../_actions/readRewindPlays'
import { sendRewindToUsers } from '../_actions/sendRewindToUsers'

type Props = {
  // Read while the rest of the form shows. Null when they couldn't be read.
  users: Promise<PickerUser[] | null>
  // The edition the invite is for
  year: number
  previewHref: string
  // Without a mail server there's nothing to send with
  isDisabled: boolean
  // Whether the emails go to the test server, which the question names
  isTestServer: boolean
  // The server's, which the dates are in
  timeZone: string
}

type ListProps = Omit<Props, 'users' | 'previewHref'> & { users: PickerUser[] }

const PLAYS_FILTERS: PlaysFilter[] = ['all', 'noPlays', 'hasPlays']
const MODES: Exclude<SelectionMode, 'none'>[] = [
  'notReceived',
  'received',
  'all',
]

function UserList({
  users,
  year,
  isDisabled,
  isTestServer,
  timeZone,
}: ListProps) {
  const t = useTranslations('Fork.RewindPicker')
  const tSettings = useTranslations('Settings')
  const format = useFormatter()
  const router = useRouter()
  const [selected, setSelected] = useState<string[]>([])
  const [filter, setFilter] = useState<PlaysFilter>('all')
  // Read the first time the filter is used, as it takes a while
  const [plays, setPlays] = useState<PlaysByUser | null>(null)
  const [isConfirming, setIsConfirming] = useState(false)
  const [isWorking, startWorking] = useTransition()
  const shown = filterByPlays(users, filter, plays)
  const picked = users.filter(({ id }) => selected.includes(id))

  function formatDate(date: string) {
    return format.dateTime(new Date(date), {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone,
    })
  }

  // What the question names is always what's picked, so changing it asks again
  function pick(ids: string[]) {
    setSelected(ids)
    setIsConfirming(false)
  }

  // With a mode, picks by it among those the filter leaves, instead of
  // keeping what was picked
  function applyFilter(
    next: PlaysFilter,
    known: PlaysByUser | null,
    mode?: SelectionMode,
  ) {
    const left = filterByPlays(users, next, known)

    setFilter(next)
    pick(mode ? selectUsers(left, mode) : keepShown(selected, left))
  }

  function changeFilter(next: PlaysFilter, mode?: SelectionMode) {
    if (next === 'all' || plays) {
      applyFilter(next, plays, mode)

      return
    }

    startWorking(async () => {
      const result = await readRewindPlays().catch(() => ({
        status: 'error' as const,
        message: tSettings('genericError'),
      }))

      if (result.status === 'error') {
        toastQueue.add({ message: result.message, status: 'error' })

        return
      }

      const known = { noPlays: result.noPlays, hasPlays: result.hasPlays }

      setPlays(known)
      applyFilter(next, known, mode)
    })
  }

  function send() {
    startWorking(async () => {
      const result = await sendRewindToUsers(picked.map(({ id }) => id)).catch(
        () => ({
          status: 'error' as const,
          message: tSettings('genericError'),
        }),
      )

      setIsConfirming(false)
      setSelected([])
      toastQueue.add(
        { message: result.message, status: result.status },
        // Errors stay until dismissed, so they can be read
        result.status === 'success' ? { timeout: 5000 } : undefined,
      )
      // Who received it, and the last run, show how it went
      router.refresh()
    })
  }

  if (!users.length) {
    return <p className='text-sm text-neutral-400'>{t('nobodyInvited')}</p>
  }

  return (
    <div className='grid gap-3'>
      <div className='grid gap-1'>
        <p className='text-sm text-neutral-300'>{t('edition', { year })}</p>
        <p className='text-xs text-neutral-400'>{t('noRecordHint')}</p>
      </div>
      <div className='flex flex-wrap items-center gap-x-4 gap-y-2'>
        <fieldset
          aria-label={t('selectLabel')}
          className='flex min-w-0 flex-wrap items-center gap-1'
        >
          {MODES.map((mode) => (
            <Button
              key={mode}
              className='selection-action'
              isDisabled={isWorking || !selectUsers(shown, mode).length}
              onPress={() => pick(selectUsers(shown, mode))}
            >
              {t(`mode.${mode}`)}
            </Button>
          ))}
          {/* Skipped on the release day for having no plays */}
          <Button
            className='selection-action'
            isDisabled={isWorking}
            onPress={() => changeFilter('noPlays', 'notReceived')}
          >
            {t('mode.skipped')}
          </Button>
          <Button
            className='selection-action'
            isDisabled={isWorking || !selected.length}
            onPress={() => pick([])}
          >
            {t('mode.none')}
          </Button>
        </fieldset>
        <fieldset
          aria-label={t('playsLabel')}
          className='flex min-w-0 flex-wrap items-center gap-1'
        >
          <span className='text-xs text-neutral-500'>{t('playsLabel')}</span>
          {PLAYS_FILTERS.map((option) => (
            <Button
              key={option}
              aria-pressed={filter === option}
              className={clsx(
                'selection-action',
                filter === option && 'bg-white/15 text-white',
              )}
              isDisabled={isWorking}
              onPress={() => changeFilter(option)}
            >
              {t(`plays.${option}`)}
            </Button>
          ))}
          {isWorking && !isConfirming && (
            <span className='text-xs text-neutral-400'>{t('checking')}</span>
          )}
        </fieldset>
      </div>
      <ul className='grid max-h-80 gap-2 overflow-y-auto rounded-xl bg-black/20 p-3 ring-1 ring-white/10 ring-inset'>
        {shown.map((user) => (
          <li key={user.id}>
            <Checkbox
              className='checkbox-wrapper items-start'
              isSelected={selected.includes(user.id)}
              isDisabled={isWorking}
              onChange={(isSelected) =>
                pick(toggleUser(selected, users, user.id, isSelected))
              }
            >
              <div className='checkbox' aria-hidden='true'></div>
              <span className='grid min-w-0 gap-x-3 gap-y-0.5 sm:flex sm:flex-wrap sm:items-baseline'>
                <span className='wrap-anywhere'>{user.name}</span>
                <span
                  className={clsx(
                    'text-xs',
                    user.sentAt ? 'text-neutral-300' : 'text-neutral-500',
                  )}
                >
                  {user.sentAt
                    ? t('received', { date: formatDate(user.sentAt) })
                    : t('noRecord')}
                </span>
                {user.emailOpened.last && (
                  <span className='text-xs text-neutral-400'>
                    {t('emailOpened', {
                      count: user.emailOpened.count,
                      date: formatDate(user.emailOpened.last),
                    })}
                  </span>
                )}
                {user.linkOpened.last && (
                  <span className='text-xs text-neutral-400'>
                    {t('linkOpened', {
                      count: user.linkOpened.count,
                      date: formatDate(user.linkOpened.last),
                    })}
                  </span>
                )}
              </span>
            </Checkbox>
          </li>
        ))}
        {!shown.length && (
          <li className='text-sm text-neutral-400'>{t('noneShown')}</li>
        )}
      </ul>
      <div className='flex flex-wrap items-center gap-2'>
        {isConfirming ? (
          <>
            <button
              type='button'
              className='button button-sm'
              onClick={send}
              disabled={isWorking}
            >
              {isWorking ? t('sending') : t('confirm')}
            </button>
            <button
              type='button'
              className='button button-sm button--glass'
              onClick={() => setIsConfirming(false)}
              disabled={isWorking}
            >
              {t('cancel')}
            </button>
          </>
        ) : (
          <button
            type='button'
            className='button button-sm button--glass'
            onClick={() => setIsConfirming(true)}
            disabled={isDisabled || isWorking || !picked.length}
          >
            {t('send', { count: picked.length })}
          </button>
        )}
        <span className='text-xs text-neutral-400'>
          {t('selected', { count: picked.length, total: users.length })}
        </span>
      </div>
      {isConfirming && (
        <div className='grid gap-1 text-sm text-neutral-300'>
          <p>
            {t(isTestServer ? 'confirmQuestionTest' : 'confirmQuestion', {
              count: picked.length,
            })}
          </p>
          <p className='text-neutral-400'>
            {picked.map(({ name }) => name).join(', ')}
          </p>
        </div>
      )}
    </div>
  )
}

function Picker({ users: request, ...props }: Omit<Props, 'previewHref'>) {
  const t = useTranslations('Fork.RewindPicker')
  const users = use(request)

  if (!users) {
    return (
      <p className='text-danger text-xs' role='alert'>
        {t('usersError')}
      </p>
    )
  }

  return <UserList users={users} {...props} />
}

export default function SendRewindPicker({ previewHref, ...props }: Props) {
  const t = useTranslations('Fork.RewindPicker')
  const tEmail = useTranslations('Settings.Email')

  return (
    <div className='grid gap-3'>
      <div>
        <a
          href={previewHref}
          target='_blank'
          className='button button-sm button--glass'
        >
          {tEmail('preview')}
        </a>
      </div>
      <Suspense
        fallback={<p className='text-sm text-neutral-400'>{t('loading')}</p>}
      >
        <Picker {...props} />
      </Suspense>
    </div>
  )
}
