import RewindContent from '@/app/rewind/_components/RewindContent'
import Loading from '@/app/rewind/_components/RewindLoading'
import { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { Suspense } from 'react'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Rewind')

  return {
    title: t('title'),
  }
}

type Props = {
  searchParams: Promise<{
    // Fork: with the key, a user's shared link, as on the Rewind page
    userId?: string
    key?: string
    // A calendar year's edition, the latest without one
    year?: string
  }>
}

// The viewer's own Rewind, even an admin's, so the same link can be sent to
// everyone. A shared link's key opens its user's instead.
export default async function RewindPlayPage({ searchParams }: Props) {
  const { userId, key, year } = await searchParams
  // Without a key the user is left out, so an admin still sees their own
  const sharedUserId = key ? userId : undefined

  return (
    <Suspense fallback={<Loading />} key={`${sharedUserId}|${key}|${year}`}>
      <RewindContent userId={sharedUserId} shareKey={key} year={year} />
    </Suspense>
  )
}
