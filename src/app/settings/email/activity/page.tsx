// Fork: what the emails did: who they went to, and who opened them or their link

import { requireSettingsAccess } from '@/lib/access'
import {
  ActivityEvent,
  readActivity,
  summarizeActivity,
} from '@/utils/emailActivity'
import { getEmailRecipients } from '@/utils/emailRecipients'
import getSettings from '@/utils/getSettings'
import { getLatestReleaseYear } from '@/utils/rewindReleaseSchedule'
import { Metadata } from 'next'
import { getFormatter, getTranslations } from 'next-intl/server'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

// How many of the latest events the page lists
const EVENTS_SHOWN = 100

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Fork.Activity')

  return { title: t('title') }
}

export default async function EmailActivityPage() {
  await requireSettingsAccess('email')

  const t = await getTranslations('Fork.Activity')
  const format = await getFormatter()
  const settings = getSettings()
  const { ignoredIps } = settings.email
  const events = await readActivity()
  const recipients = await getEmailRecipients(settings).catch(() => [])
  const names = new Map(recipients.map(({ id, name }) => [id, name]))
  const year = getLatestReleaseYear(settings, new Date())
  const users = summarizeActivity(events, ignoredIps)
  const rows = [...users]
    .map(([id, activity]) => ({ id, name: names.get(id) ?? id, activity }))
    .sort((a, b) => a.name.localeCompare(b.name))
  const latest = events
    .filter(
      (event) => !(event.ip && ignoredIps.includes(event.ip)) && !!event.userId,
    )
    .slice(-EVENTS_SHOWN)
    .reverse()

  function date(value: string | null | undefined): string {
    return value
      ? format.dateTime(new Date(value), {
          dateStyle: 'medium',
          timeStyle: 'short',
        })
      : t('never')
  }

  function opens(count: { count: number; last: string | null }): string {
    return count.count ? `${count.count} · ${date(count.last)}` : t('never')
  }

  function describe(event: ActivityEvent): string {
    return event.email
      ? `${t(`kinds.${event.kind}`)} (${t(`emails.${event.email}`)})`
      : t(`kinds.${event.kind}`)
  }

  return (
    <div className='glass-sheet grid gap-6'>
      <div className='flex flex-wrap items-baseline justify-between gap-2'>
        <h2 className='heading-settings'>{t('title')}</h2>
        <Link
          href='/settings/email'
          className='link-light text-sm text-neutral-200 underline underline-offset-2'
        >
          {t('back')}
        </Link>
      </div>
      <p className='text-sm text-neutral-400'>{t('description')}</p>

      <div className='grid gap-2'>
        <h3 className='text-sm font-semibold text-neutral-200'>
          {t('perUser')}
        </h3>
        {rows.length ? (
          <div className='overflow-x-auto'>
            <table className='w-full min-w-[32rem] text-left text-sm'>
              <thead className='text-xs text-neutral-400 uppercase'>
                <tr>
                  <th className='py-1 pr-3'>{t('user')}</th>
                  <th className='py-1 pr-3'>{t('invite', { year })}</th>
                  <th className='py-1 pr-3'>{t('emailOpened')}</th>
                  <th className='py-1'>{t('linkOpened')}</th>
                </tr>
              </thead>
              <tbody className='text-neutral-200'>
                {rows.map(({ id, name, activity }) => (
                  <tr key={id} className='border-t border-white/10'>
                    <td className='py-1.5 pr-3'>{name}</td>
                    <td className='py-1.5 pr-3'>
                      {date(activity.inviteSentAt[year])}
                    </td>
                    <td className='py-1.5 pr-3'>
                      {opens(activity.emailOpened)}
                    </td>
                    <td className='py-1.5'>{opens(activity.linkOpened)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className='text-sm text-neutral-400'>{t('empty')}</p>
        )}
      </div>

      <div className='grid gap-2'>
        <h3 className='text-sm font-semibold text-neutral-200'>
          {t('latest', { count: EVENTS_SHOWN })}
        </h3>
        {latest.length ? (
          <div className='overflow-x-auto'>
            <table className='w-full min-w-[32rem] text-left text-sm'>
              <thead className='text-xs text-neutral-400 uppercase'>
                <tr>
                  <th className='py-1 pr-3'>{t('when')}</th>
                  <th className='py-1 pr-3'>{t('user')}</th>
                  <th className='py-1 pr-3'>{t('event')}</th>
                  <th className='py-1'>{t('ip')}</th>
                </tr>
              </thead>
              <tbody className='text-neutral-200'>
                {latest.map((event, index) => (
                  <tr
                    key={`${event.at}-${event.userId}-${index}`}
                    className='border-t border-white/10'
                  >
                    <td className='py-1.5 pr-3'>{date(event.at)}</td>
                    <td className='py-1.5 pr-3'>
                      {names.get(event.userId) ?? event.userId}
                    </td>
                    <td className='py-1.5 pr-3'>{describe(event)}</td>
                    <td className='py-1.5 text-neutral-400'>
                      {event.ip ?? ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className='text-sm text-neutral-400'>{t('empty')}</p>
        )}
      </div>
    </div>
  )
}
