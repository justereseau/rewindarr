// Fork: how far each user has read their Rewind

import { requireSettingsAccess } from '@/lib/access'
import { getProgressEditions } from '@/utils/rewindProgressRows'
import { Metadata } from 'next'
import { getFormatter, getTranslations } from 'next-intl/server'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Fork.Progress')

  return { title: t('title') }
}

export default async function RewindProgressPage() {
  await requireSettingsAccess('rewind')

  const t = await getTranslations('Fork.Progress')
  const format = await getFormatter()
  const editions = await getProgressEditions()

  function date(value: string): string {
    return format.dateTime(new Date(value), {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  }

  return (
    <div className='glass-sheet grid gap-6'>
      <div className='flex flex-wrap items-baseline justify-between gap-2'>
        <h2 className='heading-settings'>{t('title')}</h2>
        <Link
          href='/settings/rewind'
          className='link-light text-sm text-neutral-200 underline underline-offset-2'
        >
          {t('back')}
        </Link>
      </div>
      <p className='text-sm text-neutral-400'>{t('description')}</p>

      {editions.length ? (
        editions.map(({ period, users }) => (
          <div key={period} className='grid gap-2'>
            <h3 className='text-sm font-semibold text-neutral-200'>
              {period === 'rolling'
                ? t('rolling')
                : t('edition', { year: period })}
            </h3>
            <div className='overflow-x-auto'>
              <table className='w-full min-w-[36rem] text-left text-sm'>
                <thead className='text-xs text-neutral-400 uppercase'>
                  <tr>
                    <th className='py-1 pr-3'>{t('user')}</th>
                    <th className='py-1 pr-3'>{t('slides')}</th>
                    <th className='py-1 pr-3'>{t('status')}</th>
                    <th className='py-1 pr-3'>{t('firstVisit')}</th>
                    <th className='py-1'>{t('lastVisit')}</th>
                  </tr>
                </thead>
                <tbody className='text-neutral-200'>
                  {users.map((user) => (
                    <tr key={user.userId} className='border-t border-white/10'>
                      <td className='py-1.5 pr-3'>{user.name}</td>
                      <td className='py-1.5 pr-3'>
                        {t('slidesOf', {
                          slide: user.slide,
                          total: user.total,
                        })}
                      </td>
                      <td className='py-1.5 pr-3'>
                        {user.isCompleted ? t('completed') : t('inProgress')}
                      </td>
                      <td className='py-1.5 pr-3'>{date(user.firstAt)}</td>
                      <td className='py-1.5'>{date(user.lastAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))
      ) : (
        <p className='text-sm text-neutral-400'>{t('empty')}</p>
      )}
    </div>
  )
}
